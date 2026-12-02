import { ensure_admin, ensure_services, print_admin_login } from "./ensure_admin.js";

ensure_admin();
ensure_services();
console.log("");
console.log("login:");
print_admin_login();
