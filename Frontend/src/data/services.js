// Sample data. Replace with API calls once the backend has trips.
const t = (from, to, operator, time, price, info) => ({ from, to, operator, time, price, info });
export const services = {
  buses: { title: "Bus tickets", type: "BUS", route: true, items: [
    t("Butwal", "Kathmandu", "Sample Deluxe", "7:00 AM", 1100, "AC, water"),
    t("Kathmandu", "Pokhara", "Sample Tourist Bus", "7:30 AM", 900, "AC, breakfast"),
    t("Butwal", "Pokhara", "Sample Yatayat", "6:15 AM", 800, "Water")] },
  flights: { title: "Domestic flights", type: "FLIGHT", route: true, items: [
    t("Kathmandu", "Pokhara", "Sample Air", "9:00 AM", 4800, "25 min"),
    t("Kathmandu", "Bhairahawa", "Sample Air", "1:20 PM", 5600, "35 min")] },
  "cable-car": { title: "Cable car rides", type: "CABLE_CAR", items: [
    t("", "Manakamana", "Kurintar station", "Daytime", 800, "Two-way"),
    t("", "Chandragiri", "Kathmandu", "Daytime", 900, "Two-way")] },
  paragliding: { title: "Paragliding", type: "PARAGLIDING", items: [
    t("", "Sarangkot, Pokhara", "Sample Gliders", "Morning", 7500, "Tandem, about 30 min"),
    t("", "Bandipur", "Sample Gliders", "Morning", 8000, "Tandem")] },
  travel: { title: "Travel packages", type: "TRAVEL_AGENCY", items: [
    t("", "Lumbini day tour", "Sample Travels", "1 day", 3500, "Guide and lunch"),
    t("", "Pokhara getaway", "Sample Travels", "3 days", 14500, "Hotel and transport")] },
};
