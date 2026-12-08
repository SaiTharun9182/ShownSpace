package com.movieevent.booking.config;

import com.zaxxer.hikari.HikariDataSource;
import jakarta.persistence.EntityManagerFactory;
import javax.sql.DataSource;
import java.util.Map;
import java.nio.file.Path;
import org.springframework.util.StringUtils;
import org.springframework.beans.factory.annotation.Value;
import org.flywaydb.core.Flyway;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.jdbc.autoconfigure.DataSourceProperties;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.DependsOn;
import org.springframework.context.annotation.FullyQualifiedAnnotationBeanNameGenerator;
import org.springframework.context.annotation.Primary;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.orm.jpa.support.OpenEntityManagerInViewFilter;
import org.springframework.core.Ordered;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean;
import org.springframework.orm.jpa.vendor.HibernateJpaVendorAdapter;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
public class ModulePersistenceConfiguration {
    private static LocalContainerEntityManagerFactoryBean entityManagerFactory(DataSource source, String schema, String ddlMode, String... packages) {
        var factory = new LocalContainerEntityManagerFactoryBean();
        factory.setDataSource(source);
        factory.setPackagesToScan(packages);
        factory.setJpaVendorAdapter(new HibernateJpaVendorAdapter());
        var properties = new java.util.HashMap<String, Object>();
        properties.put("hibernate.hbm2ddl.auto", ddlMode);
        properties.put("hibernate.show_sql", "false");
        properties.put("hibernate.physical_naming_strategy", "org.hibernate.boot.model.naming.CamelCaseToUnderscoresNamingStrategy");
        if (StringUtils.hasText(schema)) properties.put("hibernate.default_schema", schema);
        factory.setJpaPropertyMap(properties);
        return factory;
    }

    @Bean @Primary @ConfigurationProperties("app.datasource.movies")
    DataSourceProperties movieDataSourceProperties() { return new DataSourceProperties(); }

    @Bean(name="movieDataSource") @Primary
    @ConfigurationProperties("app.datasource.movies.hikari")
    DataSource movieDataSource(@Qualifier("movieDataSourceProperties") DataSourceProperties properties, @Value("${MOVIES_DATASOURCE_URL:}") String url, @Value("${app.datasource.movies.url:}") String configuredUrl, @Value("${app.datasource.movies.username:}") String username, @Value("${app.datasource.movies.password:}") String password) {
        if (StringUtils.hasText(configuredUrl)) properties.setUrl(configuredUrl);
        if (StringUtils.hasText(url)) properties.setUrl(url);
        if (StringUtils.hasText(username)) properties.setUsername(username);
        if (password != null) properties.setPassword(password);
        if (!StringUtils.hasText(properties.getUrl())) properties.setUrl(defaultDatabaseUrl("backend/data/movieeventdb"));
        return properties.initializeDataSourceBuilder().type(HikariDataSource.class).build();
    }

    @Bean @ConfigurationProperties("app.datasource.events")
    DataSourceProperties eventsDataSourceProperties() { return new DataSourceProperties(); }

    @Bean(name="eventsDataSource")
    @ConfigurationProperties("app.datasource.events.hikari")
    DataSource eventsDataSource(@Qualifier("eventsDataSourceProperties") DataSourceProperties properties, @Value("${EVENTS_DATASOURCE_URL:}") String url, @Value("${app.datasource.events.url:}") String configuredUrl, @Value("${app.datasource.events.username:}") String username, @Value("${app.datasource.events.password:}") String password) {
        if (StringUtils.hasText(configuredUrl)) properties.setUrl(configuredUrl);
        if (StringUtils.hasText(url)) properties.setUrl(url);
        if (StringUtils.hasText(username)) properties.setUsername(username);
        if (password != null) properties.setPassword(password);
        if (!StringUtils.hasText(properties.getUrl())) properties.setUrl(defaultDatabaseUrl("backend/data/events/paymentdb"));
        return properties.initializeDataSourceBuilder().type(HikariDataSource.class).build();
    }

    @Bean @ConfigurationProperties("app.datasource.sports")
    DataSourceProperties sportsDataSourceProperties() { return new DataSourceProperties(); }

    @Bean(name="sportsDataSource")
    @ConfigurationProperties("app.datasource.sports.hikari")
    DataSource sportsDataSource(@Qualifier("sportsDataSourceProperties") DataSourceProperties properties, @Value("${SPORTS_DATASOURCE_URL:}") String url, @Value("${app.datasource.sports.url:}") String configuredUrl, @Value("${app.datasource.sports.username:}") String username, @Value("${app.datasource.sports.password:}") String password) {
        if (StringUtils.hasText(configuredUrl)) properties.setUrl(configuredUrl);
        if (StringUtils.hasText(url)) properties.setUrl(url);
        if (StringUtils.hasText(username)) properties.setUsername(username);
        if (password != null) properties.setPassword(password);
        if (!StringUtils.hasText(properties.getUrl())) properties.setUrl(defaultDatabaseUrl("backend/data/sports/sportshub") + ";AUTO_SERVER=TRUE;MODE=PostgreSQL");
        return properties.initializeDataSourceBuilder().type(HikariDataSource.class).build();
    }

    private static String defaultDatabaseUrl(String relativePath) {
        Path workingDirectory = Path.of(System.getProperty("user.dir")).toAbsolutePath().normalize();
        Path projectRoot = workingDirectory.getFileName() != null
                && workingDirectory.getFileName().toString().equalsIgnoreCase("backend")
                ? workingDirectory.getParent()
                : workingDirectory;
        return "jdbc:h2:file:" + projectRoot.resolve(relativePath).normalize().toString().replace('\\', '/');
    }

    @Bean(name="sportsFlyway", initMethod="migrate")
    Flyway sportsFlyway(@Qualifier("sportsDataSource") DataSource source, @Value("${app.datasource.sports.schema:}") String schema, @Value("${app.datasource.sports.flyway-locations:classpath:db/sports-migration}") String locations) {
        var configuration = Flyway.configure().dataSource(source).locations(locations);
        if (StringUtils.hasText(schema)) configuration.schemas(schema).defaultSchema(schema).createSchemas(false);
        return configuration.load();
    }

    @Bean(name="movieEntityManagerFactory") @Primary
    LocalContainerEntityManagerFactoryBean movieEntityManagerFactory(@Qualifier("movieDataSource") DataSource source, @Value("${app.datasource.movies.schema:}") String schema) {
        return entityManagerFactory(source, schema, "update", "com.movieevent.booking.entity");
    }

    @Bean(name="eventsEntityManagerFactory")
    LocalContainerEntityManagerFactoryBean eventsEntityManagerFactory(@Qualifier("eventsDataSource") DataSource source, @Value("${app.datasource.events.schema:}") String schema) {
        return entityManagerFactory(source, schema, "update", "com.payment.gateway.entity");
    }

    @Bean(name="sportsEntityManagerFactory") @DependsOn("sportsFlyway")
    LocalContainerEntityManagerFactoryBean sportsEntityManagerFactory(@Qualifier("sportsDataSource") DataSource source, @Value("${app.datasource.sports.schema:}") String schema) {
        return entityManagerFactory(source, schema, "validate", "com.sportshub.domain", "com.sportshub.payment.entity");
    }

    @Bean(name="movieTransactionManager") @Primary
    PlatformTransactionManager movieTransactionManager(@Qualifier("movieEntityManagerFactory") EntityManagerFactory factory) {
        return new JpaTransactionManager(factory);
    }

    @Bean(name="eventsTransactionManager")
    PlatformTransactionManager eventsTransactionManager(@Qualifier("eventsEntityManagerFactory") EntityManagerFactory factory) {
        return new JpaTransactionManager(factory);
    }

    @Bean(name="sportsTransactionManager")
    PlatformTransactionManager sportsTransactionManager(@Qualifier("sportsEntityManagerFactory") EntityManagerFactory factory) {
        return new JpaTransactionManager(factory);
    }

    @Bean
    FilterRegistrationBean<OpenEntityManagerInViewFilter> eventsOpenEntityManagerInView() {
        var filter = new OpenEntityManagerInViewFilter();
        filter.setEntityManagerFactoryBeanName("eventsEntityManagerFactory");
        var registration = new FilterRegistrationBean<>(filter);
        registration.addUrlPatterns("/events-api/*");
        registration.setOrder(Ordered.HIGHEST_PRECEDENCE + 10);
        registration.setName("eventsOpenEntityManagerInViewFilter");
        return registration;
    }

    @Bean
    org.springframework.boot.CommandLineRunner eventsSchemaPatch(@Qualifier("eventsDataSource") DataSource source) {
        return args -> new JdbcTemplate(source).execute(
                "ALTER TABLE IF EXISTS nightlife_venues ADD COLUMN IF NOT EXISTS approval_status VARCHAR(32) DEFAULT 'APPROVED' NOT NULL");
    }

    @Configuration
    @EnableJpaRepositories(basePackages="com.movieevent.booking.repository", entityManagerFactoryRef="movieEntityManagerFactory", transactionManagerRef="movieTransactionManager", nameGenerator=FullyQualifiedAnnotationBeanNameGenerator.class)
    static class MovieRepositories { }

    @Configuration
    @EnableJpaRepositories(basePackages="com.payment.gateway.repository", entityManagerFactoryRef="eventsEntityManagerFactory", transactionManagerRef="eventsTransactionManager", nameGenerator=FullyQualifiedAnnotationBeanNameGenerator.class)
    static class EventsRepositories { }

    @Configuration
    @EnableJpaRepositories(basePackages={"com.sportshub.repository", "com.sportshub.payment.repository"}, entityManagerFactoryRef="sportsEntityManagerFactory", transactionManagerRef="sportsTransactionManager", nameGenerator=FullyQualifiedAnnotationBeanNameGenerator.class)
    static class SportsRepositories { }
}


