
package com.movieevent.booking;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.context.annotation.FullyQualifiedAnnotationBeanNameGenerator;

@SpringBootApplication(scanBasePackages = {"com.movieevent.booking", "com.payment.gateway", "com.sportshub"}, nameGenerator = FullyQualifiedAnnotationBeanNameGenerator.class)
@EnableScheduling
public class MovieEventBookingApplication {

    public static void main(String[] args) {
        SpringApplication.run(MovieEventBookingApplication.class, args);
    }
}
