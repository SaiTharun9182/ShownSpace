package com.movieevent.booking.service;

import com.movieevent.booking.dto.GroupBookingRequest;
import com.movieevent.booking.entity.GroupBooking;
import com.movieevent.booking.repository.GroupBookingRepository;
import com.movieevent.booking.repository.ShowRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class GroupBookingService {

    private final GroupBookingRepository groupBookingRepository;
    private final ShowRepository showRepository;

    public GroupBookingService(
            GroupBookingRepository groupBookingRepository,
            ShowRepository showRepository) {
        this.groupBookingRepository = groupBookingRepository;
        this.showRepository = showRepository;
    }

    @Transactional
    public GroupBooking createRequest(GroupBookingRequest request) {
        if (!showRepository.existsById(request.getShowId())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Movie show not found"
            );
        }

        GroupBooking group = new GroupBooking();
        group.setShowId(request.getShowId());
        group.setCustomerMobile(request.getCustomerMobile().trim());
        group.setGroupSize(request.getGroupSize());
        group.setSpecialRequirements(request.getSpecialRequirements());
        group.setStatus("REQUESTED");

        return groupBookingRepository.save(group);
    }

    public List<GroupBooking> getByCustomer(String mobile) {
        return groupBookingRepository
                .findByCustomerMobileOrderByCreatedAtDesc(mobile);
    }

    public GroupBooking getByReference(String reference) {
        return groupBookingRepository.findByRequestReference(reference)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Group booking request not found"
                ));
    }

    @Transactional
    public GroupBooking updateStatus(
            String reference,
            String newStatus) {

        if (!List.of("APPROVED", "REJECTED", "CANCELLED")
                .contains(newStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Status must be APPROVED, REJECTED, or CANCELLED"
            );
        }

        GroupBooking group = getByReference(reference);

        if (!"REQUESTED".equals(group.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only requests with REQUESTED status can be updated"
            );
        }

        group.setStatus(newStatus);
        return groupBookingRepository.save(group);
    }
}