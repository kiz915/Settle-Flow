package com.settleflow.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class SettleFlowApplication {

    public static void main(String[] args) {
        SpringApplication.run(SettleFlowApplication.class, args);
    }
}
