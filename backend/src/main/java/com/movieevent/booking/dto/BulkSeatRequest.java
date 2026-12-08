
package com.movieevent.booking.dto;

import java.util.List;

public class BulkSeatRequest {

    private List<String> rowLabels;

    private Integer seatsPerRow;

    private String category = "REGULAR";

    public BulkSeatRequest() {
    }

    public List<String> getRowLabels() {
        return rowLabels;
    }

    public void setRowLabels(List<String> rowLabels) {
        this.rowLabels = rowLabels;
    }

    public Integer getSeatsPerRow() {
        return seatsPerRow;
    }

    public void setSeatsPerRow(Integer seatsPerRow) {
        this.seatsPerRow = seatsPerRow;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }
}
