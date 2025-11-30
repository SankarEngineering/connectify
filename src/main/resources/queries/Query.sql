-- name: findUser
-- params: id, status
SELECT id, name, email
FROM users
WHERE id = :id AND status = :status;

-- name: findByIds
-- params: ids
SELECT id, name, email
FROM users
WHERE id IN (:ids);

-- name: insertUser
-- params: username, email
INSERT INTO users(username, email)
VALUES (:username, :email);

-- name: updateUser
-- params: id, email
UPDATE users SET email = :email
WHERE id = :id;

-- name: deleteUser
-- params: id
DELETE FROM users WHERE id = :id;
