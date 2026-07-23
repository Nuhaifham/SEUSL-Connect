package lk.ac.seusl.connect.repository;

import lk.ac.seusl.connect.model.Order;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderRepository extends MongoRepository<Order, String> {
    List<Order> findByStudentId(String studentId);
    List<Order> findByRestaurantId(String restaurantId);
    List<Order> findByRestaurantIdAndStatusNot(String restaurantId, String status);
}
