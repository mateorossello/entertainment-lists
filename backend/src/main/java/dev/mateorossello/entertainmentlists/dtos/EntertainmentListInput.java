package dev.mateorossello.entertainmentlists.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record EntertainmentListInput(
    @NotBlank(message = "Name cannot be empty")
    @Size(max = 100, message = "Name cannot exceed 100 characters")
    String name,

    @NotBlank(message = "Provider cannot be empty")
    String provider,
    
    @NotBlank(message = "Type cannot be empty")
    String type,
    
    List<Long> entertainmentEntityIds
) {}
