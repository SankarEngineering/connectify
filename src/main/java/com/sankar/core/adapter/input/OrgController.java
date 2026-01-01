package com.sankar.core.adapter.input;

import com.sankar.core.domain.dto.request.AddUserRequest;
import com.sankar.core.domain.dto.request.OrgCreationRequest;
import com.sankar.core.domain.port.input.OrganizationManagementUseCase;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.*;
import org.springframework.data.repository.query.Param;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;


@Transactional
@RestController
@RequestMapping("/api/organization")
public class OrgController {

    final OrganizationManagementUseCase organizationManagementUseCase;

    public OrgController(OrganizationManagementUseCase organizationManagementUseCase) {
        this.organizationManagementUseCase = organizationManagementUseCase;
    }

    @PostMapping
    public ResponseEntity<?> register(@RequestBody OrgCreationRequest orgCreationRequest) {
        return organizationManagementUseCase.register(orgCreationRequest);
    }

    @GetMapping("/{userId}")
    public ResponseEntity<?> getOrgByUser(@PathVariable(name = "userId") Long userId) {
        return organizationManagementUseCase.getOrgByUser(userId);
    }

    @GetMapping("/users")
    public ResponseEntity<Page<?>> getOrgUsers(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
            @RequestParam(required = false) String search) {

        Pageable pageable = PageRequest.of(page, size, Sort.by("id").ascending());

        Page<?> users = organizationManagementUseCase.getOrgUsers(pageable, search);

        return ResponseEntity.ok(users);
    }

    @PostMapping("/users")
    public ResponseEntity<?> addOrgUser(@RequestBody AddUserRequest addUserRequest) {
        boolean success = organizationManagementUseCase.addOrgUser(addUserRequest);
        return ResponseEntity.ok(success);
    }

    @DeleteMapping("/users/{userId}")
    public ResponseEntity<?> removeUserRequest(@PathVariable("userId") Long userId) {
        return organizationManagementUseCase.removeUser(userId);
    }


}
