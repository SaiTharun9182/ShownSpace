package com.payment.gateway.service;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
@Component
public class EventOrganiserSeeder implements ApplicationRunner {
    private final EventOrganiserService service;
    public EventOrganiserSeeder(EventOrganiserService service) { this.service = service; }
    @Override public void run(ApplicationArguments args) { service.seedIfEmpty(); }
}
