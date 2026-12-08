
package com.payment.gateway.service;

import java.time.LocalDateTime;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment.gateway.entity.Customer;
import com.payment.gateway.entity.Payment;
import com.payment.gateway.entity.PaymentReceipt;
import com.payment.gateway.repository.CustomerRepository;
import com.payment.gateway.repository.PaymentRepository;
import com.payment.gateway.repository.PaymentReceiptRepository;

@Service
public class PaymentReceiptService {

    private final PaymentRepository paymentRepository;
    private final CustomerRepository customerRepository;
    private final PaymentReceiptRepository receiptRepository;

    public PaymentReceiptService(
            PaymentRepository paymentRepository,
            CustomerRepository customerRepository,
            PaymentReceiptRepository receiptRepository) {

        this.paymentRepository = paymentRepository;
        this.customerRepository = customerRepository;
        this.receiptRepository = receiptRepository;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public PaymentReceipt generateReceipt(Long paymentId) {

        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Payment not found"));

        if (!"SUCCESS".equals(payment.getPaymentStatus())) {
            throw new IllegalStateException(
                    "Receipt is available only after confirmed payment");
        }

        PaymentReceipt existing = receiptRepository
                .findByPaymentId(paymentId)
                .orElse(null);

        if (existing != null) {
            return existing;
        }

        Customer customer = customerRepository
                .findById(payment.getCustomerId())
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Customer not found"));

        PaymentReceipt receipt = new PaymentReceipt();

        receipt.setReceiptNumber(
                "RCT-" + UUID.randomUUID()
                        .toString().substring(0, 8)
                        .toUpperCase());

        receipt.setPaymentId(payment.getId());
        receipt.setCustomerId(customer.getId());
        receipt.setCustomerName(customer.getFullName());
        receipt.setCustomerEmail(customer.getEmail());
        receipt.setMobileNumber(customer.getMobileNumber());
        receipt.setAmount(payment.getAmount());
        receipt.setPaymentMethod(payment.getPaymentMethod());
        receipt.setTransactionReference(
                payment.getTransactionReference());
        receipt.setGeneratedAt(LocalDateTime.now());

        return receiptRepository.save(receipt);
    }
}
