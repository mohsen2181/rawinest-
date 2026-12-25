terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  type        = string
  default     = "us-east-1"
  description = "AWS region (us-east-1 is required for CloudFront ACM certificates)."
}

variable "domain_name" {
  type        = string
  default     = "storrytelling.mycloudhomelab.click"
  description = "Custom domain name for the Hikaya Kids MVP."
}

variable "hosted_zone_id" {
  type        = string
  default     = "Z09846627Y11XD5N543Z"
  description = "Route 53 Hosted Zone ID for mycloudhomelab.click."
}
