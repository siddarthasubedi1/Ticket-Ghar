import Input from "../ui/Input";

export default function PassengerForm({ seatNumber, value, onChange }) {
    const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });

    return (
        <fieldset className="card grid gap-3 sm:grid-cols-2">
            <legend className="px-1 font-bold">Passenger in seat {seatNumber}</legend>
            <Input label="Full name" required maxLength={150} autoComplete="name" value={value.name || ""} onChange={set("name")} />
            <Input label="Age" type="number" min="1" max="120" required value={value.age || ""} onChange={set("age")} />
            <Input label="Mobile number" type="tel" inputMode="numeric" pattern="9[78][0-9]{8}" title="10 digits starting with 97 or 98" placeholder="98XXXXXXXX" required value={value.phone || ""} onChange={set("phone")} />
            <label className="label">Gender
                <select required value={value.gender || ""} onChange={set("gender")} className="field mt-1">
                    <option value="">Choose</option>
                    <option value="M">Male</option>
                    <option value="F">Female</option>
                    <option value="O">Other</option>
                </select>
            </label>
        </fieldset>
    );
}
