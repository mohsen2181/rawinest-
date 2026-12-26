data "archive_file" "api_lambda" {
  type        = "zip"
  output_path = "${path.module}/api_lambda.zip"

  source {
    content  = file("${path.module}/../mvp/api_lambda/lambda_function.py")
    filename = "lambda_function.py"
  }

  source {
    content  = file("${path.module}/../mvp/stories.json")
    filename = "stories.json"
  }
}

resource "aws_bedrock_guardrail" "child_safe" {
  name                      = "rawinest-child-safe"
  description               = "Strict child-safety guardrail for RawiNest Arabic stories (ages 2-14)."
  blocked_input_messaging   = "Please choose a friendly, child-safe story topic!"
  blocked_outputs_messaging = "Let's try a different, fun story adventure!"

  content_policy_config {
    filters_config {
      input_strength  = "HIGH"
      output_strength = "HIGH"
      type            = "HATE"
    }
    filters_config {
      input_strength  = "HIGH"
      output_strength = "HIGH"
      type            = "INSULTS"
    }
    filters_config {
      input_strength  = "HIGH"
      output_strength = "HIGH"
      type            = "SEXUAL"
    }
    filters_config {
      input_strength  = "HIGH"
      output_strength = "HIGH"
      type            = "VIOLENCE"
    }
    filters_config {
      input_strength  = "HIGH"
      output_strength = "HIGH"
      type            = "MISCONDUCT"
    }
    filters_config {
      input_strength  = "HIGH"
      output_strength = "NONE"
      type            = "PROMPT_ATTACK"
    }
  }
}

resource "aws_bedrock_guardrail_version" "child_safe" {
  guardrail_arn = aws_bedrock_guardrail.child_safe.guardrail_arn
  description   = "Initial child-safe production version"
}

resource "aws_dynamodb_table" "stories" {
  name         = "rawinest-mvp-stories"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "story_id"

  attribute {
    name = "story_id"
    type = "S"
  }
}

resource "aws_dynamodb_table" "waitlist" {
  name         = "rawinest-mvp-waitlist"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "email"

  attribute {
    name = "email"
    type = "S"
  }
}

data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "api_lambda" {
  name               = "rawinest-mvp-api-role"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

resource "aws_iam_role_policy_attachment" "lambda_logs" {
  role       = aws_iam_role.api_lambda.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_iam_role_policy" "api_lambda_access" {
  name = "rawinest-mvp-api-access"
  role = aws_iam_role.api_lambda.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["dynamodb:Scan", "dynamodb:GetItem", "dynamodb:PutItem"]
        Resource = [aws_dynamodb_table.stories.arn, aws_dynamodb_table.waitlist.arn]
      },
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject", "s3:PutObject", "s3:ListBucket"]
        Resource = [aws_s3_bucket.site.arn, "${aws_s3_bucket.site.arn}/*"]
      },
      {
        Effect   = "Allow"
        Action   = ["bedrock:InvokeModel", "bedrock:ApplyGuardrail"]
        Resource = "*"
      },
      {
        Effect   = "Allow"
        Action   = ["polly:SynthesizeSpeech"]
        Resource = "*"
      }
    ]
  })
}

resource "aws_lambda_function" "api" {
  function_name    = "rawinest-mvp-api"
  role             = aws_iam_role.api_lambda.arn
  handler          = "lambda_function.lambda_handler"
  runtime          = "python3.12"
  timeout          = 60
  memory_size      = 512
  filename         = data.archive_file.api_lambda.output_path
  source_code_hash = data.archive_file.api_lambda.output_base64sha256

  environment {
    variables = {
      TABLE_NAME          = aws_dynamodb_table.stories.name
      WAITLIST_TABLE_NAME = aws_dynamodb_table.waitlist.name
      PROGRESS_TABLE_NAME = aws_dynamodb_table.progress.name
      BUCKET_NAME         = aws_s3_bucket.site.bucket
      BEDROCK_MODEL_ID    = "us.anthropic.claude-haiku-4-5-20251001-v1:0"
      GUARDRAIL_ID        = aws_bedrock_guardrail.child_safe.guardrail_id
      GUARDRAIL_VERSION   = aws_bedrock_guardrail_version.child_safe.version
    }
  }
}

resource "aws_apigatewayv2_api" "api" {
  name          = "rawinest-mvp-http-api"
  protocol_type = "HTTP"
}

resource "aws_apigatewayv2_integration" "api" {
  api_id                 = aws_apigatewayv2_api.api.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.api.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "health" {
  api_id    = aws_apigatewayv2_api.api.id
  route_key = "GET /api/health"
  target    = "integrations/${aws_apigatewayv2_integration.api.id}"
}

resource "aws_apigatewayv2_route" "stories" {
  api_id    = aws_apigatewayv2_api.api.id
  route_key = "GET /api/stories"
  target    = "integrations/${aws_apigatewayv2_integration.api.id}"
}

resource "aws_apigatewayv2_route" "generate" {
  api_id    = aws_apigatewayv2_api.api.id
  route_key = "POST /api/generate"
  target    = "integrations/${aws_apigatewayv2_integration.api.id}"
}

resource "aws_apigatewayv2_route" "tts" {
  api_id    = aws_apigatewayv2_api.api.id
  route_key = "POST /api/tts"
  target    = "integrations/${aws_apigatewayv2_integration.api.id}"
}

resource "aws_apigatewayv2_route" "waitlist" {
  api_id    = aws_apigatewayv2_api.api.id
  route_key = "POST /api/waitlist"
  target    = "integrations/${aws_apigatewayv2_integration.api.id}"
}

resource "aws_apigatewayv2_route" "kb" {
  api_id    = aws_apigatewayv2_api.api.id
  route_key = "GET /api/kb"
  target    = "integrations/${aws_apigatewayv2_integration.api.id}"
}

resource "aws_apigatewayv2_route" "ask" {
  api_id    = aws_apigatewayv2_api.api.id
  route_key = "POST /api/ask"
  target    = "integrations/${aws_apigatewayv2_integration.api.id}"
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.api.id
  name        = "$default"
  auto_deploy = true

  default_route_settings {
    throttling_burst_limit = 10
    throttling_rate_limit  = 5
  }
}

resource "aws_lambda_permission" "apigw" {
  statement_id  = "AllowExecutionFromAPIGateway"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.api.execution_arn}/*/*"
}

data "aws_cloudfront_cache_policy" "caching_disabled" {
  name = "Managed-CachingDisabled"
}

data "aws_cloudfront_origin_request_policy" "all_viewer_except_host" {
  name = "Managed-AllViewerExceptHostHeader"
}

output "api_endpoint" {
  value = aws_apigatewayv2_api.api.api_endpoint
}

output "guardrail_id" {
  value = aws_bedrock_guardrail.child_safe.guardrail_id
}
