package dev.mateorossello.entertainmentlists.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AuthRequest(
    @NotBlank(message = "Username cannot be blank")
    @Size(max = 100, message = "Username cannot exceed 100 characters")
    String username,
    
    @NotBlank(message = "Password cannot be blank")
    @Size(min = 6, max = 100, message = "Password must be between 6 and 100 characters long")
    String password
) {}
