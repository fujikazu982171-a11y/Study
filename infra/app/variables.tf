variable "my_ip" {
  description = "接続を許可する自宅の IP アドレス（末尾に /32 を付ける）。値は terraform.tfvars に書く"
  type        = string

  validation {
    condition     = can(cidrhost(var.my_ip, 0)) && endswith(var.my_ip, "/32")
    error_message = "my_ip は 203.0.113.10/32 のように、1つのアドレスを指定してください。"
  }
}
