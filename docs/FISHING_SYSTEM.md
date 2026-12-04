# Pond fishing

Select Thihan and get the old rod for free at the farmyard storage shed. Select the rod marker at the pond or choose **Go Fishing** from the pond menu. Thihan walks to the bank, equips the rod and casts for five energy. The pond menu also offers **Collect Water** to either character.

A cast resolves in two to five active seconds. The bite chance is 60%, 70%, 80% or 90% at rod levels 1 through 4. Each new cast captures the current rod level and can miss. A pending cast from an older save retains its former rules. A miss has its own message. A real bite has a moving float, line tension, splashes, a sound and an exclamation mark. Click **Reel in** repeatedly or press **E** once per reel. Small, medium and large fish require three, five and seven reels. Once hooked, the fish waits for the player indefinitely. Switching characters does not clear the attempt. Overnight suspends it and **Resume Fishing** at the pond restores it without another energy charge.

| Fish | Myanmar name | Weight range | Kyat/kg |
| --- | --- | --- | ---: |
| Tilapia | တီလားပီးယား | 0.20–0.80 kg | 45 |
| Catfish | ငါးခူ | 0.30–1.50 kg | 55 |
| Snakehead | ငါးရံ့ | 0.50–2.50 kg | 65 |
| Rohu | ငါးမြစ်ချင်း | 0.80–3.00 kg | 75 |

Species and weight are drawn once at the bite. The catch result shows the fish, weight, size and estimated value, rounded to a whole kyat using its price per kilogram. Thihan holds the fish until the player packs it. A full basket leaves the fish in hand. At the refrigerator or general storage, either character can move a specific fish by weight or take it in hand. Juju selects a stored fish for cooking. Uncle Ben buys the selected fish by ID and weight at the listed price. Reservation at the stove makes that fish unavailable to the cart until the player cancels the recipe.

Save version 12 stores the rod, miss count, reel progress, hooked fish, catches, experience, and each fish’s ID, weight, price inputs and location. Legacy fish counts in the basket, pantry and refrigerator become individual fish at fixed weights and their original values.

## Verified behavior

Browser checks covered a cast, one reel followed by a character switch, the rest of the reels, the catch display, basket packing, a refrigerator transfer, recipe cancellation, cooked portions and a separate confirmed sale. Deterministic tests cover repeated misses, all four V2.4 probability thresholds, preservation of a legacy pending cast, size-dependent effort, save and load at a bite, and physical inventory identity across cooking and sales.
