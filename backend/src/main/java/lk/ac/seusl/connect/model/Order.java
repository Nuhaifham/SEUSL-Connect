package lk.ac.seusl.connect.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "orders")
public class Order {
    @Id
    private String id;
    
    private String studentId;
    private String studentName;
    private String hostelAddress; // e.g. Block B, Oluvil Girls Hostel
    
    private String restaurantId;
    private String restaurantName;
    
    private List<OrderItem> items;
    private double total;
    
    // Status: PLACED, PREPARING, OUT_FOR_DELIVERY, ARRIVED_AT_GATE, COLLECTED
    private String status = "PLACED";
    
    private LocalDateTime timestamp = LocalDateTime.now();

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrderItem {
        private String id;
        private String name;
        private double price;
        private int quantity;
    }
}
