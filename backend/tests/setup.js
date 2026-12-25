process.env.NODE_ENV = "test";

process.env.DATABASE_URL =
  "postgres://test_user:test_password@127.0.0.1:5434/trackline_test";

process.env.JWT_SECRET =
  "trackline-test-secret-not-for-production";