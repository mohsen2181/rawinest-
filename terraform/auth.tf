# Amazon Cognito Parent Authentication + Cloud Progress Sync for RawiNest

resource "aws_cognito_user_pool" "parents" {
  name                     = "rawinest-parents"
  username_attributes      = ["email"]
  auto_verified_attributes = ["email"]

  password_policy {
    minimum_length    = 8
    require_lowercase = true
    require_numbers   = true
    require_symbols   = false
    require_uppercase = false
  }

  account_recovery_setting {
    recovery_mechanism {
      name     = "verified_email"
      priority = 1
    }
  }

  verification_message_template {
    default_email_option = "CONFIRM_WITH_CODE"
    email_subject        = "RawiNest — Verify your parent account"
    email_message        = "Welcome to RawiNest! Your verification code is {####}."
  }
}

resource "aws_cognito_user_pool_client" "web" {
  name         = "rawinest-web"
  user_pool_id = aws_cognito_user_pool.parents.id

  generate_secret = false
  explicit_auth_flows = [
    "ALLOW_USER_PASSWORD_AUTH",
    "ALLOW_REFRESH_TOKEN_AUTH",
    "ALLOW_USER_SRP_AUTH",
  ]
  prevent_user_existence_errors = "ENABLED"
}

resource "aws_dynamodb_table" "progress" {
  name         = "rawinest-mvp-progress"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "user_id"

  attribute {
    name = "user_id"
    type = "S"
  }
}

resource "aws_iam_role_policy" "api_lambda_progress" {
  name = "rawinest-mvp-api-progress"
  role = aws_iam_role.api_lambda.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["dynamodb:GetItem", "dynamodb:PutItem"]
        Resource = [aws_dynamodb_table.progress.arn]
      }
    ]
  })
}

resource "aws_apigatewayv2_authorizer" "cognito" {
  api_id           = aws_apigatewayv2_api.api.id
  authorizer_type  = "JWT"
  name             = "rawinest-cognito-jwt"
  identity_sources = ["$request.header.Authorization"]

  jwt_configuration {
    audience = [aws_cognito_user_pool_client.web.id]
    issuer   = "https://cognito-idp.us-east-1.amazonaws.com/${aws_cognito_user_pool.parents.id}"
  }
}

resource "aws_apigatewayv2_route" "progress_get" {
  api_id             = aws_apigatewayv2_api.api.id
  route_key          = "GET /api/progress"
  target             = "integrations/${aws_apigatewayv2_integration.api.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

resource "aws_apigatewayv2_route" "progress_put" {
  api_id             = aws_apigatewayv2_api.api.id
  route_key          = "PUT /api/progress"
  target             = "integrations/${aws_apigatewayv2_integration.api.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

output "cognito_user_pool_id" {
  value = aws_cognito_user_pool.parents.id
}

output "cognito_client_id" {
  value = aws_cognito_user_pool_client.web.id
}

output "cognito_region" {
  value = "us-east-1"
}

output "progress_table_name" {
  value = aws_dynamodb_table.progress.name
}
