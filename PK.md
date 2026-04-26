# Core PK Mathematics

## 1. Volume of Distribution & Concentration Scaling

Total plasma volume is calculated from body weight:
$$V_{\text{plasma}} = V_{d, \text{per kg}} \times \text{Weight (kg)} \times 1000 \quad \text{[mL]}$$

For a given amount of active hormone $A(t)$ (in **mg**), the concentration in clinical units is scaled as follows:

**Estradiol (pg/mL)**:
$$C_{\text{E2}}(t) = \frac{A(t) \times 10^9}{V_{\text{plasma}}}$$

**Testosterone (ng/dL)**:
$$C_{\text{T}}(t) = \frac{A(t) \times 10^8}{V_{\text{plasma}}}$$

## 2. Injections (Three-Compartment Depot Model)

Models injectable esters (e.g., EV, EB, EC, TC) via a 3-compartment sequential chain: 
**Depot ($k_1$) $\rightarrow$ Ester in Blood ($k_2$) $\rightarrow$ Active Hormone in Blood ($k_3$) $\rightarrow$ Cleared**.

The model splits the dose into a **fast** branch (fraction $f$) and a **slow** branch (fraction $1-f$).

The amount of active hormone from one branch is analytically solved as:
$$ A_{\text{branch}}(t) = \text{Dose} \cdot F \cdot k_1 \cdot k_2 \left[ \frac{e^{-k_1 t}}{(k_1 - k_2)(k_1 - k_3)} + \frac{e^{-k_2 t}}{-(k_1 - k_2)(k_2 - k_3)} + \frac{e^{-k_3 t}}{(k_1 - k_3)(k_2 - k_3)} \right] $$

Where:
- $F$ = Bioavailability
- $k_1$ = Absorption rate from depot
- $k_2$ = Hydrolysis rate of the ester
- $k_3$ = Elimination/clearance rate

Total injection amount:
$$ A_{\text{injection}}(t) = A_{\text{fast}}(t) + A_{\text{slow}}(t) $$

## 3. Oral & Transdermal Gels (One-Compartment Model)

Modeled using the Bateman function for first-order absorption ($k_a$) and first-order elimination ($k_e$).

$$ A(t) = \text{Dose} \cdot F \cdot \frac{k_a}{k_a - k_e} \left( e^{-k_e t} - e^{-k_a t} \right) $$

## 4. Transdermal Patches

Patches use a zero-order release model with a constant entry rate $R$ (mg/h).

- **While patch is applied ($t \le t_{\text{wear}}$):**
  $$ A(t) = \frac{R}{k_3} \left( 1 - e^{-k_3 t} \right) $$
- **After patch is removed ($t > t_{\text{wear}}$):**
  $$ A(t) = \frac{R}{k_3} \left( 1 - e^{-k_3 t_{\text{wear}}} \right) e^{-k_3 (t - t_{\text{wear}})} $$

## 5. Sublingual (Dual-Pathway Model)

The dose is split physically into two pathways:
1. **Mucosal (Fast):** Fraction $\theta$, absorbs rapidly directly into blood.
2. **Swallowed (Slow):** Fraction $1 - \theta$, swallowed and behaves identically to an oral dose.

- For **E2**, both branches use the Bateman function (with different absorption rates).
- For **EV**, the mucosal branch utilizes the 3-Compartment model (requires hydrolysis), while the swallowed branch utilizes the Bateman function.

## 6. Superposition

Total concentration is the linear sum of all historical dose events $A_{\text{event}}$ evaluated at time $t$:

$$ \text{Total Concentration}(t) = \sum_{\text{events}} A_{\text{event}}(t - t_{\text{event}}) \times \frac{\text{Unit Scale}}{V_{\text{plasma}}} $$
