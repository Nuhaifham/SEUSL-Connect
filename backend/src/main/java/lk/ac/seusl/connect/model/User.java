package lk.ac.seusl.connect.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "users")
public class User {
    @Id
    private String id;
    
    private String email;
    private String password; // hashed in production
    private String name;
    private String registrationNumber;
    private String faculty;
    private String department;
    private String phone;
    
    // Azure Blob Storage link to profile picture
    private String profilePic;
    
    private String role; // student, welfare, registrar, vendor, admin
    
    // Azure Blob Storage link to Student ID photo
    private String studentIdCard;
    
    // ID Card status: NOT_UPLOADED, PENDING, VERIFIED, REJECTED
    private String studentIdStatus = "NOT_UPLOADED";
    
    private String restaurantId; // For food vendors to link with their eatery
}
