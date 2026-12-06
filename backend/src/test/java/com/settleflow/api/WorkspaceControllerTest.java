package com.settleflow.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:settleflow_test;DB_CLOSE_DELAY=-1"
})
@AutoConfigureMockMvc
class WorkspaceControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void workspaceLoadsSeededInvoicesAndSettings() throws Exception {
        mockMvc.perform(get("/api/v1/workspace"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.settings.companyName").value("Apex Digital Studio"))
                .andExpect(jsonPath("$.invoices").isArray());
    }

    @Test
    void simulateDisputeFlagsInvoiceAndPausesAutomation() throws Exception {
        mockMvc.perform(post("/api/v1/invoices/inv-1/simulate-reply")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"replyText\":\"Holding payment due to incomplete deliverable quality dispute\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.blocker").value("dispute_flagged"))
                .andExpect(jsonPath("$.status").value("escalated"));
    }

    @Test
    void approveAndMarkPaidUpdatesInvoiceStatus() throws Exception {
        mockMvc.perform(post("/api/v1/invoices/inv-2/approve")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"subject\":\"Updated INV-4076\",\"body\":\"Confirmed PO #8841\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("sent"));

        mockMvc.perform(post("/api/v1/invoices/inv-2/mark-paid"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("paid"))
                .andExpect(jsonPath("$.daysOverdue").value(0));
    }

    @Test
    void autopilotDispatchesVerifiedNonDisputeInvoices() throws Exception {
        mockMvc.perform(post("/api/v1/workspace/autopilot"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dispatchedCount").isNumber());
    }

    @Test
    void checklistUpdatesReadinessScoreAndVendorProfileLoads() throws Exception {
        mockMvc.perform(post("/api/v1/invoices/inv-3/checklist")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"poRequired\":true,\"poVerified\":true,\"apContactVerified\":true,\"taxDocsOnFile\":true,\"portalRegistered\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.readinessScore").value(100))
                .andExpect(jsonPath("$.preSendBlocked").value(false));

        mockMvc.perform(get("/api/v1/vendor-profile"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.companyName").value("Apex Digital Studio"));
    }
}
