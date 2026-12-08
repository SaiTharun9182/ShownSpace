import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.*;
import java.util.*;

/** One-off, transactional H2-to-Neon transfer for ShownSpace's testing branch. */
public final class H2ToNeonTransfer {
    record Source(String schema, Path file, String label) {}
    record Table(String sourceName, String targetName, List<String> sourceColumns, List<String> targetColumns) {}
    static Path root;
    static Properties env;

    public static void main(String[] args) throws Exception {
        boolean apply = Arrays.asList(args).contains("--apply");
        boolean verifyOnly = Arrays.asList(args).contains("--verify");
        locateConfig();
        if (!"testing".equals(env.getProperty("NEON_BRANCH"))) throw new IllegalStateException("Refusing a Neon branch other than testing.");
        String url = required("SPRING_DATASOURCE_URL");
        String user = required("SPRING_DATASOURCE_USERNAME");
        String password = required("SPRING_DATASOURCE_PASSWORD");
        List<Source> sources = List.of(
            new Source("movies", root.resolve("migration-backup/h2-source/backend-data/movieeventdb"), "Movies"),
            new Source("events", root.resolve("migration-backup/h2-source/backend-data/events/paymentdb"), "Events"),
            new Source("sports", root.resolve("migration-backup/h2-source/backend-data/sports/sportshub"), "Sports")
        );
        Class.forName("org.h2.Driver");
        Class.forName("org.postgresql.Driver");
        try (Connection pg = DriverManager.getConnection(url, user, password)) {
            pg.setAutoCommit(false);
            try {
                List<List<Table>> plans = new ArrayList<>();
                for (Source source : sources) {
                    try (Connection h2 = DriverManager.getConnection("jdbc:h2:file:" + source.file().toAbsolutePath().normalize() + ";IFEXISTS=TRUE;ACCESS_MODE_DATA=r", "sa", "")) {
                        List<Table> tables = inspectAndPlan(h2, pg, source);
                        plans.add(tables);
                    }
                }
                verifyRootExtra();
                if (verifyOnly) {
                    pg.rollback();
                    verify(url, user, password, sources);
                    return;
                }
                if (!apply) {
                    System.out.println("Preflight passed. No Neon rows were changed. Re-run with --apply to transfer.");
                    pg.rollback();
                    return;
                }
                for (int i = 0; i < sources.size(); i++) {
                    Source source = sources.get(i);
                    try (Connection h2 = DriverManager.getConnection("jdbc:h2:file:" + source.file().toAbsolutePath().normalize() + ";IFEXISTS=TRUE;ACCESS_MODE_DATA=r", "sa", "")) {
                        transfer(h2, pg, source, plans.get(i));
                    }
                }
                pg.commit();
                System.out.println("All three domain schemas committed in one Neon transaction.");
            } catch (Exception e) {
                pg.rollback();
                throw e;
            }
        }
        verify(url, user, password, sources);
        verifyRootExtra();
    }

    static List<Table> inspectAndPlan(Connection h2, Connection pg, Source source) throws Exception {
        DatabaseMetaData hm = h2.getMetaData(), pm = pg.getMetaData();
        Map<String, String> targetTables = new TreeMap<>();
        try (ResultSet rs = pm.getTables(null, source.schema(), "%", new String[]{"TABLE"})) {
            while (rs.next()) targetTables.put(rs.getString("TABLE_NAME").toLowerCase(Locale.ROOT), rs.getString("TABLE_NAME"));
        }
        List<Table> result = new ArrayList<>();
        long totalRows = 0;
        try (ResultSet rs = hm.getTables(null, "PUBLIC", "%", new String[]{"TABLE"})) {
            while (rs.next()) {
                String table = rs.getString("TABLE_NAME");
                if (table.equalsIgnoreCase("flyway_schema_history")) continue;
                String target = targetTables.get(table.toLowerCase(Locale.ROOT));
                if (target == null) throw new IllegalStateException(source.label() + " table missing from Neon schema " + source.schema() + ": " + table);
                LinkedHashMap<String, String> sourceColumns = new LinkedHashMap<>();
                try (ResultSet c = hm.getColumns(null, "PUBLIC", table, "%")) {
                    while (c.next()) sourceColumns.put(c.getString("COLUMN_NAME").toLowerCase(Locale.ROOT), c.getString("COLUMN_NAME"));
                }
                Map<String, Boolean> targetColumns = new HashMap<>();
                try (ResultSet c = pm.getColumns(null, source.schema(), target, "%")) {
                    while (c.next()) targetColumns.put(c.getString("COLUMN_NAME").toLowerCase(Locale.ROOT), Objects.toString(c.getString("IS_AUTOINCREMENT"), "NO").equalsIgnoreCase("YES") || !Objects.toString(c.getString("COLUMN_DEF"), "").isBlank() || c.getString("NULLABLE").equals("1"));
                }
                List<String> ordered = new ArrayList<>();
                List<String> targetOrdered = new ArrayList<>();
                for (String col : sourceColumns.keySet()) {
                    if (!targetColumns.containsKey(col)) throw new IllegalStateException(source.label() + "." + table + " column missing from Neon: " + col);
                    ordered.add(sourceColumns.get(col));
                    targetOrdered.add(col);
                }
                for (Map.Entry<String, Boolean> col : targetColumns.entrySet()) {
                    if (!sourceColumns.containsKey(col.getKey()) && !col.getValue()) throw new IllegalStateException(source.label() + "." + table + " has a required Neon-only column: " + col.getKey());
                }
                long count;
                try (Statement s = h2.createStatement(); ResultSet c = s.executeQuery("SELECT COUNT(*) FROM \"" + table + "\"")) { c.next(); count = c.getLong(1); }
                totalRows += count;
                result.add(new Table(table, target, ordered, targetOrdered));
            }
        }
        result = foreignKeyOrder(pm, source.schema(), result);
        System.out.println(source.label() + ": " + result.size() + " source tables, " + totalRows + " rows; matching Neon schema " + source.schema() + ".");
        return result;
    }

    static List<Table> foreignKeyOrder(DatabaseMetaData metadata, String schema, List<Table> tables) throws SQLException {
        Map<String, Table> byName = new TreeMap<>();
        for (Table t : tables) byName.put(t.targetName().toLowerCase(Locale.ROOT), t);
        Map<String, Set<String>> dependents = new HashMap<>();
        Map<String, Integer> dependencies = new HashMap<>();
        for (String key : byName.keySet()) { dependents.put(key, new TreeSet<>()); dependencies.put(key, 0); }
        for (Table t : tables) {
            String child = t.targetName().toLowerCase(Locale.ROOT);
            Set<String> parents = new HashSet<>();
            try (ResultSet fk = metadata.getImportedKeys(null, schema, t.targetName())) {
                while (fk.next()) {
                    String parent = fk.getString("PKTABLE_NAME").toLowerCase(Locale.ROOT);
                    if (byName.containsKey(parent) && !parent.equals(child)) parents.add(parent);
                    else if (parent.equals(child)) throw new IllegalStateException("Self-referencing table needs a deferred import: " + schema + "." + t.targetName());
                }
            }
            for (String parent : parents) {
                dependents.get(parent).add(child);
                dependencies.put(child, dependencies.get(child) + 1);
            }
        }
        PriorityQueue<String> ready = new PriorityQueue<>();
        dependencies.forEach((name, count) -> { if (count == 0) ready.add(name); });
        List<Table> ordered = new ArrayList<>();
        while (!ready.isEmpty()) {
            String name = ready.remove();
            ordered.add(byName.get(name));
            for (String child : dependents.get(name)) {
                int left = dependencies.compute(child, (k, v) -> v - 1);
                if (left == 0) ready.add(child);
            }
        }
        if (ordered.size() != tables.size()) throw new IllegalStateException("Foreign-key cycle in " + schema + " prevents a safe ordered transfer.");
        return ordered;
    }

    static void transfer(Connection h2, Connection pg, Source source, List<Table> tables) throws Exception {
        String schema = quote(source.schema());
        List<Table> reverse = new ArrayList<>(tables);
        Collections.reverse(reverse);
        for (Table t : reverse) try (Statement s = pg.createStatement()) { s.executeUpdate("DELETE FROM " + schema + "." + quote(t.targetName())); }
        long moved = 0;
        for (Table t : tables) {
            String sourceCols = String.join(",", t.sourceColumns().stream().map(H2ToNeonTransfer::quote).toList());
            String targetCols = String.join(",", t.targetColumns().stream().map(H2ToNeonTransfer::quote).toList());
            String select = "SELECT " + sourceCols + " FROM " + quote(t.sourceName());
            String marks = String.join(",", Collections.nCopies(t.sourceColumns().size(), "?"));
            String insert = "INSERT INTO " + schema + "." + quote(t.targetName()) + " (" + targetCols + ") VALUES (" + marks + ")";
            try (Statement read = h2.createStatement(ResultSet.TYPE_FORWARD_ONLY, ResultSet.CONCUR_READ_ONLY);
                 ResultSet rows = read.executeQuery(select);
                 PreparedStatement write = pg.prepareStatement(insert)) {
                while (rows.next()) {
                    for (int i = 0; i < t.sourceColumns().size(); i++) write.setObject(i + 1, rows.getObject(i + 1));
                    write.addBatch();
                    if ((moved % 500) == 499) write.executeBatch();
                    moved++;
                }
                write.executeBatch();
            }
            resetIdentitySequences(pg, source.schema(), t);
        }
        System.out.println(source.label() + ": transferred " + moved + " rows across " + tables.size() + " tables.");
    }

    static void resetIdentitySequences(Connection pg, String schema, Table table) throws SQLException {
        try (ResultSet columns = pg.getMetaData().getColumns(null, schema, table.targetName(), "%")) {
            while (columns.next()) {
                String col = columns.getString("COLUMN_NAME");
                if (!Objects.toString(columns.getString("IS_AUTOINCREMENT"), "NO").equalsIgnoreCase("YES")) continue;
                String sequence;
                try (PreparedStatement q = pg.prepareStatement("SELECT pg_get_serial_sequence(?, ?)")) {
                    q.setString(1, schema + "." + table.targetName());
                    q.setString(2, col);
                    try (ResultSet result = q.executeQuery()) { result.next(); sequence = result.getString(1); }
                }
                if (sequence == null) continue;
                Object max;
                try (Statement q = pg.createStatement(); ResultSet result = q.executeQuery("SELECT MAX(" + quote(col) + ") FROM " + quote(schema) + "." + quote(table.targetName()))) { result.next(); max = result.getObject(1); }
                try (PreparedStatement q = pg.prepareStatement(max == null ? "SELECT setval(?::regclass, 1, false)" : "SELECT setval(?::regclass, ?, true)")) {
                    q.setString(1, sequence);
                    if (max != null) q.setLong(2, ((Number) max).longValue());
                    q.execute();
                }
            }
        }
    }

    static void verify(String url, String user, String password, List<Source> sources) throws Exception {
        try (Connection pg = DriverManager.getConnection(url, user, password)) {
            for (Source source : sources) {
                try (Connection h2 = DriverManager.getConnection("jdbc:h2:file:" + source.file().toAbsolutePath().normalize() + ";IFEXISTS=TRUE;ACCESS_MODE_DATA=r", "sa", "")) {
                    List<Table> tables = inspectAndPlan(h2, pg, source);
                    for (Table t : tables) {
                        long a = count(h2, "\"" + t.sourceName() + "\"");
                        long b = count(pg, quote(source.schema()) + "." + quote(t.targetName()));
                        if (a != b) throw new IllegalStateException(source.schema() + "." + t.targetName() + " row-count mismatch: H2=" + a + ", Neon=" + b);
                    }
                }
            }
        }
        System.out.println("Verification passed: every imported table has the same row count as its H2 source.");
    }

    static long count(Connection c, String table) throws SQLException {
        try (Statement s = c.createStatement(); ResultSet rs = s.executeQuery("SELECT COUNT(*) FROM " + table)) { rs.next(); return rs.getLong(1); }
    }

    static void verifyRootExtra() throws Exception {
        Path extra = root.resolve("migration-backup/h2-source/root-data/movieeventdb");
        try (Connection c = DriverManager.getConnection("jdbc:h2:file:" + extra.toAbsolutePath().normalize() + ";IFEXISTS=TRUE;ACCESS_MODE_DATA=r", "sa", "")) {
            long tables = 0, rows = 0;
            try (ResultSet rs = c.getMetaData().getTables(null, "PUBLIC", "%", new String[]{"TABLE"})) {
                while (rs.next()) { String t = rs.getString("TABLE_NAME"); if (t.equalsIgnoreCase("flyway_schema_history")) continue; tables++; rows += count(c, quote(t)); }
            }
            if (rows != 0) throw new IllegalStateException("Root-level extra H2 database contains " + rows + " rows; it needs a separate preservation mapping.");
            System.out.println("Root-level extra H2 file preserved in migration-backup: " + tables + " tables, 0 rows.");
        }
    }

    static String required(String key) { return Objects.requireNonNull(env.getProperty(key), "Missing " + key); }
    static String quote(String s) { return "\"" + s.replace("\"", "\"\"") + "\""; }

    static void locateConfig() throws IOException {
        Path dir = Path.of(System.getProperty("user.dir")).toAbsolutePath().normalize();
        while (dir != null && !Files.exists(dir.resolve(".env.local"))) dir = dir.getParent();
        if (dir == null) throw new IOException("Could not find root .env.local");
        root = dir;
        env = new Properties();
        for (String line : Files.readAllLines(root.resolve(".env.local"))) {
            if (line.startsWith("\uFEFF")) line = line.substring(1);
            int i = line.indexOf('=');
            if (i > 0) env.setProperty(line.substring(0, i).trim(), line.substring(i + 1).trim());
        }
    }
}
