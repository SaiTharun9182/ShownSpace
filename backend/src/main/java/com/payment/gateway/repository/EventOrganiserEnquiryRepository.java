package com.payment.gateway.repository;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.EventOrganiserEnquiry;
public interface EventOrganiserEnquiryRepository extends JpaRepository<EventOrganiserEnquiry, String> {
    List<EventOrganiserEnquiry> findAllByOrderByCreatedAtDesc();
    List<EventOrganiserEnquiry> findByOwnerMobileOrderByCreatedAtDesc(String mobile);
}
