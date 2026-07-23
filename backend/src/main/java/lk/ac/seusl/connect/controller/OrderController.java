package lk.ac.seusl.connect.controller;

import lk.ac.seusl.connect.model.Order;
import lk.ac.seusl.connect.repository.OrderRepository;
import lk.ac.seusl.connect.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;
import java.util.Random;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class OrderController {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private NotificationService notificationService;

    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<Order>> getStudentOrders(@PathVariable String studentId) {
        return ResponseEntity.ok(orderRepository.findByStudentId(studentId));
    }

    @GetMapping("/vendor/{restaurantId}")
    public ResponseEntity<List<Order>> getVendorOrders(@PathVariable String restaurantId) {
        return ResponseEntity.ok(orderRepository.findByRestaurantId(restaurantId));
    }

    @PostMapping
    public ResponseEntity<Order> placeOrder(@RequestBody Order order) {
        // Generate random 4-digit order number
        int randomId = 1000 + new Random().nextInt(9000);
        order.setId(String.valueOf(randomId));
        order.setStatus("PLACED");
        
        Order saved = orderRepository.save(order);
        
        notificationService.sendNotification(
                order.getStudentId(),
                "Your food order from " + order.getRestaurantName() + " has been placed successfully.",
                "food_arrival"
        );
        
        return ResponseEntity.ok(saved);
    }

    /**
     * Update order state tracker (Vendor / Rider).
     */
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable String id, @RequestParam String status) {
        Optional<Order> orderOpt = orderRepository.findById(id);
        if (!orderOpt.isPresent()) {
            return ResponseEntity.notFound().build();
        }

        Order order = orderOpt.get();
        order.setStatus(status);
        orderRepository.save(order);

        // Core Requirement: Alert student when status transitions
        if ("PREPARING".equalsIgnoreCase(status)) {
            notificationService.sendNotification(
                    order.getStudentId(),
                    order.getRestaurantName() + " has accepted and is now preparing your food order.",
                    "food_arrival"
            );
        } else if ("OUT_FOR_DELIVERY".equalsIgnoreCase(status)) {
            notificationService.sendNotification(
                    order.getStudentId(),
                    "Your food order is out for delivery! A rider is heading to your hostel gate.",
                    "food_arrival"
            );
        } else if ("ARRIVED_AT_GATE".equalsIgnoreCase(status)) {
            // Send high-priority alert when food arrives at hostel gate
            notificationService.sendNotification(
                    order.getStudentId(),
                    "Your food has arrived at the gate. Please collect it.",
                    "food_arrival"
            );
        } else if ("COLLECTED".equalsIgnoreCase(status)) {
            notificationService.sendNotification(
                    order.getStudentId(),
                    "Order complete. You have collected your food from the gate.",
                    "food_arrival"
            );
        }

        return ResponseEntity.ok(order);
    }
}
