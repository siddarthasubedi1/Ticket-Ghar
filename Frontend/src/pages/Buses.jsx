import TransportSearch from "./TransportSearch";
import { searchBuses } from "../services/busService";

export default function Buses() {
    return <TransportSearch key="bus" theme="bus" only="buses" search={searchBuses} title="Bus tickets across Nepal" intro="Compare operators, pick your seat and pay online."
        routes={[["Kathmandu", "Pokhara"], ["Butwal", "Kathmandu"], ["Pokhara", "Chitwan"], ["Kathmandu", "Lumbini"]]}
        faq={[["Can I choose my seat?", "Yes. Open a trip with View seats and select from the seat map."]]} />;
}
