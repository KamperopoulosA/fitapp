package com.densitycoach.auth;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
    "density.auth.disabled=false",
    "density.auth.fallback-email=",
    "density.admin.email=admin@densitycoach.local",
    "density.admin.password=ChangeMeAdmin123"
})
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class AuthControllerSecurityTest {
  private static final ObjectMapper objectMapper = new ObjectMapper();

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private AppUserRepository userRepository;

  @Autowired
  private PasswordEncoder passwordEncoder;

  @Test
  void registrationCreatesUserAndReturnsToken() throws Exception {
    mockMvc.perform(post("/api/v1/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"user@example.com","password":"Password123","displayName":"Beta User"}
                """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.token").isString())
        .andExpect(jsonPath("$.user.email").value("user@example.com"))
        .andExpect(jsonPath("$.user.role").value("USER"));
  }

  @Test
  void seededAdminCanLogin() throws Exception {
    mockMvc.perform(post("/api/v1/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"admin@densitycoach.local","password":"ChangeMeAdmin123"}
                """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.token").isString())
        .andExpect(jsonPath("$.user.role").value("ADMIN"));
  }

  @Test
  void duplicateEmailReturnsConflict() throws Exception {
    registerUser("repeat@example.com", "Password123", "Repeat User");

    mockMvc.perform(post("/api/v1/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"repeat@example.com","password":"Password123","displayName":"Repeat User"}
                """))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("CONFLICT"));
  }

  @Test
  void invalidPasswordLengthReturnsFieldErrors() throws Exception {
    mockMvc.perform(post("/api/v1/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"short@example.com","password":"short","displayName":"Short User"}
                """))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
        .andExpect(jsonPath("$.fieldErrors", hasSize(1)))
        .andExpect(jsonPath("$.fieldErrors[0].field").value("password"));
  }

  @Test
  void loginRejectsDisabledUserWithClearMessage() throws Exception {
    var user = new AppUser("disabled@example.com", passwordEncoder.encode("Password123"), "Disabled User", UserRole.USER);
    user.setEnabled(false);
    userRepository.save(user);

    mockMvc.perform(post("/api/v1/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"disabled@example.com","password":"Password123"}
                """))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.message").value("Account is disabled. Contact admin to restore access."));
  }

  @Test
  void loginRejectsSoftDeletedUser() throws Exception {
    var user = new AppUser("deleted@example.com", passwordEncoder.encode("Password123"), "Deleted User", UserRole.USER);
    user.softDelete(null);
    userRepository.save(user);

    mockMvc.perform(post("/api/v1/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"deleted@example.com","password":"Password123"}
                """))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.message").value("Invalid email or password"));
  }

  @Test
  void userCanChangePasswordAndLoginWithNewPassword() throws Exception {
    var token = registerUser("change@example.com", "Password123", "Change User");

    mockMvc.perform(post("/api/v1/auth/change-password")
            .header("Authorization", "Bearer " + token)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"currentPassword":"Password123","newPassword":"NewPassword123"}
                """))
        .andExpect(status().isNoContent());

    mockMvc.perform(post("/api/v1/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"change@example.com","password":"NewPassword123"}
                """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.token").isString());
  }

  @Test
  void adminCanResetUserPassword() throws Exception {
    MvcResult registered = mockMvc.perform(post("/api/v1/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"reset@example.com","password":"Password123","displayName":"Reset User"}
                """))
        .andExpect(status().isOk())
        .andReturn();
    var userId = objectMapper.readTree(registered.getResponse().getContentAsString()).at("/user/id").asText();
    var adminToken = loginAdmin();

    mockMvc.perform(post("/api/v1/admin/users/{userId}/reset-password", userId)
            .header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"newPassword":"ResetPassword123"}
                """))
        .andExpect(status().isNoContent());

    mockMvc.perform(post("/api/v1/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"reset@example.com","password":"ResetPassword123"}
                """))
        .andExpect(status().isOk());
  }

  @Test
  void adminUserChangesAreAudited() throws Exception {
    MvcResult registered = mockMvc.perform(post("/api/v1/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"audit@example.com","password":"Password123","displayName":"Audit User"}
                """))
        .andExpect(status().isOk())
        .andReturn();
    var userId = objectMapper.readTree(registered.getResponse().getContentAsString()).at("/user/id").asText();
    var adminToken = loginAdmin();

    mockMvc.perform(patch("/api/v1/admin/users/{userId}", userId)
            .header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"audit-updated@example.com","displayName":"Audit Updated","role":"ADMIN","enabled":false}
                """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.email").value("audit-updated@example.com"))
        .andExpect(jsonPath("$.displayName").value("Audit Updated"))
        .andExpect(jsonPath("$.role").value("ADMIN"))
        .andExpect(jsonPath("$.enabled").value(false));

    mockMvc.perform(get("/api/v1/admin/audit-log")
            .header("Authorization", "Bearer " + adminToken))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[?(@.action == 'USER_PROFILE_UPDATED')]").exists())
        .andExpect(jsonPath("$[?(@.action == 'USER_ROLE_CHANGED')]").exists())
        .andExpect(jsonPath("$[?(@.action == 'USER_ENABLED_CHANGED')]").exists());
  }

  @Test
  void adminPasswordResetAndUserDeleteAreAudited() throws Exception {
    MvcResult registered = mockMvc.perform(post("/api/v1/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"delete-audit@example.com","password":"Password123","displayName":"Delete Audit"}
                """))
        .andExpect(status().isOk())
        .andReturn();
    var userId = objectMapper.readTree(registered.getResponse().getContentAsString()).at("/user/id").asText();
    var adminToken = loginAdmin();

    mockMvc.perform(post("/api/v1/admin/users/{userId}/reset-password", userId)
            .header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"newPassword":"ResetPassword123"}
                """))
        .andExpect(status().isNoContent());

    mockMvc.perform(delete("/api/v1/admin/users/{userId}", userId)
            .header("Authorization", "Bearer " + adminToken))
        .andExpect(status().isNoContent());

    mockMvc.perform(get("/api/v1/admin/audit-log")
            .header("Authorization", "Bearer " + adminToken))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[?(@.action == 'PASSWORD_RESET')]").exists())
        .andExpect(jsonPath("$[?(@.action == 'USER_HARD_DELETED')]").exists());
  }

  @Test
  void adminCannotDeleteOwnAccount() throws Exception {
    var adminToken = loginAdmin();
    MvcResult me = mockMvc.perform(get("/api/v1/auth/me")
            .header("Authorization", "Bearer " + adminToken))
        .andExpect(status().isOk())
        .andReturn();
    var adminUserId = objectMapper.readTree(me.getResponse().getContentAsString()).get("id").asText();

    mockMvc.perform(delete("/api/v1/admin/users/{userId}", adminUserId)
            .header("Authorization", "Bearer " + adminToken))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.message").value("You cannot delete your own admin account"));
  }

  @Test
  void protectedApisRequireAuthenticationAndAdminRole() throws Exception {
    mockMvc.perform(get("/api/v1/templates"))
        .andExpect(status().isUnauthorized());

    mockMvc.perform(get("/actuator/health"))
        .andExpect(status().isOk());

    var userToken = registerUser("plain@example.com", "Password123", "Plain User");
    mockMvc.perform(get("/api/v1/admin/overview")
            .header("Authorization", "Bearer " + userToken))
        .andExpect(status().isForbidden());
  }

  private String registerUser(String email, String password, String displayName) throws Exception {
    MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"%s","password":"%s","displayName":"%s"}
                """.formatted(email, password, displayName)))
        .andExpect(status().isOk())
        .andReturn();
    return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
  }

  private String loginAdmin() throws Exception {
    MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"admin@densitycoach.local","password":"ChangeMeAdmin123"}
                """))
        .andExpect(status().isOk())
        .andReturn();
    return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
  }
}
