locals {
  retention_days = 7
}
output "days" {
  value = local.retention_days
}
