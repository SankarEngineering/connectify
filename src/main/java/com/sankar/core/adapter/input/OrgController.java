package com.sankar.core.adapter.input;

import com.sankar.core.domain.dto.request.AddUserRequest;
import com.sankar.core.domain.dto.request.OrgCreationRequest;
import com.sankar.core.domain.port.input.OrganizationManagementUseCase;
import org.springdoc.core.converters.models.PageableAsQueryParam;
import org.springframework.data.domain.Pageable;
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
    @PageableAsQueryParam
    public ResponseEntity<?> getOrgUsers(Pageable pageable) {
        return ResponseEntity.ok(organizationManagementUseCase.getOrgUsers(pageable));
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
