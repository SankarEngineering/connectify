package com.sankar.core.domain.dto.request;

public class UserDtoRequest {
    public static class UserCreationRequest {
        private String firstName;
        private String lastName;
        private String email;
        private String password;

        public UserCreationRequest() {
        }

        public UserCreationRequest(String firstName, String lastName, String email, String password) {
            this.firstName = firstName;
            this.lastName = lastName;
            this.email = email;
            this.password = password;
        }

        public String getFirstName() {
            return firstName;
        }

        public void setFirstName(String firstName) {
            this.firstName = firstName;
        }

        public String getLastName() {
            return lastName;
        }

        public void setLastName(String lastName) {
            this.lastName = lastName;
        }

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }

        @Override
        public String toString() {
            return "UserCreationRequest{" +
                    "firstName='" + firstName + '\'' +
                    ", lastName='" + lastName + '\'' +
                    ", email='" + email + '\'' +
                    ", password='***'" +
                    '}';
        }
    }
    public record UserLoginRequest(String email, String password) {
    }
    public record AddUserRequest(String email, String firstName, String lastName, String password) {
        public String getUserName(){
            return firstName+" "+lastName;
        }
    }

    public record ForgetPassword(String email, String password, String otp) {
    }

    public record ResetPassword(String password, String newPassword) {
    }

}
