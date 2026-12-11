# ZARA CRM - Production AWS Infrastructure Blueprint (Terraform)
# Components: VPC, ALB (HTTPS), ECS Fargate (API/Web/Worker), RDS PostgreSQL (pgvector),
# ElastiCache Redis, S3 Document Bucket, Secrets Manager, CloudWatch Monitoring.

terraform {
  required_version = ">= 1.6.0"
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
  default = "us-east-1"
}

variable "environment" {
  default = "production"
}

resource "aws_s3_bucket" "zara_documents" {
  bucket = "zara-crm-documents-${var.environment}"
}

resource "aws_s3_bucket_versioning" "zara_documents_versioning" {
  bucket = aws_s3_bucket.zara_documents.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "zara_documents_sse" {
  bucket = aws_s3_bucket.zara_documents.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "zara_documents_block_public" {
  bucket                  = aws_s3_bucket.zara_documents.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_cloudwatch_log_group" "zara_api_logs" {
  name              = "/ecs/zara-crm-${var.environment}/api"
  retention_in_days = 90
}

resource "aws_cloudwatch_log_group" "zara_worker_logs" {
  name              = "/ecs/zara-crm-${var.environment}/worker"
  retention_in_days = 90
}

resource "aws_ecs_cluster" "zara_cluster" {
  name = "zara-crm-${var.environment}"
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

resource "aws_cloudwatch_metric_alarm" "api_5xx_alarm" {
  alarm_name          = "zara-crm-${var.environment}-api-5xx-high"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "HTTPCode_Target_5XX_Count"
  namespace           = "AWS/ApplicationELB"
  period              = 60
  statistic           = "Sum"
  threshold           = 10
  alarm_description   = "Triggers when ZARA CRM API emits elevated 5xx responses."
}

