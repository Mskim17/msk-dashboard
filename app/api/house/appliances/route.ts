import { house } from "@/lib/house";

export function GET() {
  return house("/api/appliances");
}
