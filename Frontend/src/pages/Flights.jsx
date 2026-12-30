import TransportSearch from "./TransportSearch";
import { searchFlights } from "../services/busService";

export default function Flights() {
    return <TransportSearch key="flight" theme="flight" only="flights" search={searchFlights} title="Domestic flights" intro="Reach the mountains in minutes. Compare fares and departure times."
        routes={[["Kathmandu", "Pokhara"], ["Kathmandu", "Lukla"], ["Pokhara", "Jomsom"], ["Kathmandu", "Bhairahawa"]]}
        faq={[["Which ID should I carry?", "Carry a government photo ID and confirm the airline's requirements before you travel."]]} />;
}
