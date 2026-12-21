output "instance_id" {
  description = "EC2 instance ID"
  value       = aws_instance.app.id
}

output "public_ip" {
  description = "EC2 public IPv4 address"
  value       = aws_instance.app.public_ip
}

output "public_url" {
  description = "Public application URL"
  value       = "http://${aws_instance.app.public_ip}"
}

output "ecr_registry" {
  description = "ECR registry hostname"
  value       = local.ecr_registry
}

output "ecr_server_repository_url" {
  description = "Server image repository URL"
  value       = aws_ecr_repository.server.repository_url
}

output "ecr_client_repository_url" {
  description = "Client image repository URL"
  value       = aws_ecr_repository.client.repository_url
}

output "github_deploy_role_arn" {
  description = "IAM role ARN assumed by GitHub Actions via OIDC"
  value       = aws_iam_role.github_deploy.arn
}
