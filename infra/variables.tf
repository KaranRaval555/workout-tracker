variable "aws_region" {
  description = "AWS region for all resources"
  type        = string
  default     = "us-east-1"
}

variable "aws_profile" {
  description = "Local AWS CLI profile used by Terraform"
  type        = string
  default     = "wtd"
}

variable "project_name" {
  description = "Project name used for tags and resource names"
  type        = string
  default     = "workout-tracker"
}

variable "github_owner" {
  description = "GitHub repository owner"
  type        = string
  default     = "KaranRaval555"
}

variable "github_repo" {
  description = "GitHub repository name"
  type        = string
  default     = "workout-tracker"
}

variable "github_branch" {
  description = "Branch allowed to assume the GitHub deploy role"
  type        = string
  default     = "main"
}

variable "instance_type" {
  description = "EC2 instance type"
  type        = string
  default     = "t3.micro"
}

variable "db_name" {
  description = "PostgreSQL database name"
  type        = string
  default     = "workout_tracker"
}

variable "db_user" {
  description = "PostgreSQL application user"
  type        = string
  default     = "workout"
}
