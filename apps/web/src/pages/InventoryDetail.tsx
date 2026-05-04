import { useParams } from "react-router-dom";

export default function InventoryDetail() {
  const { id } = useParams();
  return <div>Inventory Detail Page for ID: {id}</div>;
}
