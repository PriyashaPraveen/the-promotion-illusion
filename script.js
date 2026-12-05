
const $ = (id) => document.getElementById(id);

const defaults = {
    price: 50,
    cost: 25,
    volume: 1000,
    discount: 20,
    uplift: 40,
    pullForward: 30
};

const currency = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
});

const number = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0
});

function money(value) {
    return currency.format(value);
}

function signedMoney(value) {
    return (value > 0 ? "+" : "") + money(value);
}

function percent(value) {
    if (!Number.isFinite(value)) return "N/A";
    return (value > 0 ? "+" : "") + value.toFixed(1) + "%";
}

// Update slider labels

function updateLabels() {
    ["discount", "uplift", "pullForward"].forEach(id => {
        $(id + "Value").textContent = $(id).value + "%";
    });
}

// Apply result colors

function setMetric(id, text, value) {
    const element = $(id);

    element.textContent = text;
    element.classList.remove("positive", "negative", "neutral");

    element.classList.add(
        !Number.isFinite(value) || value === 0
            ? "neutral"
            : value > 0
                ? "positive"
                : "negative"
    );
}

// Main simulation

function simulate() {

    const price = $("price").valueAsNumber;
    const cost = $("cost").valueAsNumber;
    const volume = $("volume").valueAsNumber;

    const discount = Number($("discount").value) / 100;
    const uplift = Number($("uplift").value) / 100;
    const pullForward = Number($("pullForward").value) / 100;

    // Input validation

    $("errorMessage").textContent = "";

    if (
        ![price, cost, volume].every(Number.isFinite) ||
        price <= 0 ||
        cost < 0 ||
        volume <= 0 ||
        !Number.isInteger(volume)
    ) {
        $("errorMessage").textContent =
            "Enter a valid selling price, unit cost and whole-number sales volume.";

        clearResults();
        return;
    }

    // Baseline scenario

    const baselineRevenue = price * volume;
    const baselineMargin = price - cost;
    const baselineProfit = baselineMargin * volume;

    // Promotional scenario

    const promoPrice = price * (1 - discount);
    const promoVolume = Math.round(volume * (1 + uplift));
    const promoMargin = promoPrice - cost;

    const promoRevenue = promoPrice * promoVolume;
    const promoProfit = promoMargin * promoVolume;

    // Incrementality

    const additionalUnits = promoVolume - volume;

    const borrowedUnits = Math.round(
        additionalUnits * pullForward
    );

    const trueIncrementalUnits =
        additionalUnits - borrowedUnits;

    // Future profit sacrificed through pull-forward

    const futureProfitLost =
        borrowedUnits * baselineMargin;

    const adjustedProfitImpact =
        promoProfit - baselineProfit - futureProfitLost;

    // Percentage changes

    const revenueChange =
        ((promoRevenue - baselineRevenue) /
            baselineRevenue) * 100;

    const profitChange = baselineProfit > 0
        ? ((promoProfit - baselineProfit) /
            baselineProfit) * 100
        : NaN;

    // Break-even uplift after pull-forward

    const effectiveMargin =
        promoMargin - pullForward * baselineMargin;

    const breakEvenUplift = effectiveMargin > 0
        ? Math.max(
            0,
            ((baselineMargin - promoMargin) /
                effectiveMargin) * 100
        )
        : Infinity;

    // Update headline metrics

    setMetric(
        "revenueChange",
        percent(revenueChange),
        revenueChange
    );

    setMetric(
        "profitChange",
        percent(profitChange),
        profitChange
    );

    setMetric(
        "incrementalUnits",
        number.format(trueIncrementalUnits),
        trueIncrementalUnits
    );

    setMetric(
        "adjustedProfit",
        signedMoney(adjustedProfitImpact),
        adjustedProfitImpact
    );

    // Comparison table

    const rows = [
        [
            "Selling price",
            money(price),
            money(promoPrice)
        ],
        [
            "Units sold",
            number.format(volume),
            number.format(promoVolume)
        ],
        [
            "Revenue",
            money(baselineRevenue),
            money(promoRevenue)
        ],
        [
            "Margin per unit",
            money(baselineMargin),
            money(promoMargin)
        ],
        [
            "Contribution profit",
            money(baselineProfit),
            money(promoProfit)
        ],
        [
            "Borrowed future sales",
            "0",
            number.format(borrowedUnits)
        ],
        [
            "Future contribution displaced",
            money(0),
            money(futureProfitLost)
        ],
        [
            "Adjusted contribution",
            money(baselineProfit),
            money(promoProfit - futureProfitLost)
        ]
    ];

    $("comparisonTable").innerHTML = rows
        .map(row => `
            <tr>
                <td>${row[0]}</td>
                <td>${row[1]}</td>
                <td>${row[2]}</td>
            </tr>
        `)
        .join("");

    // Strategic decision engine

    let verdict;
    let recommendation;
    let status;

    if (baselineMargin <= 0) {

        verdict = "Review your unit economics";
        recommendation =
            "The product is not generating positive contribution at its original price. Review pricing and unit costs before evaluating promotional growth.";

        status = "negative";

    } else if (promoMargin <= 0) {

        verdict = "Unsustainable discount";
        recommendation =
            "The promotional selling price does not exceed the unit cost. Additional sales cannot generate positive unit contribution. Reduce the discount or reconsider the promotion.";

        status = "negative";

    } else if (adjustedProfitImpact > 0.005) {

        verdict = "Genuine incremental value";
        recommendation =
            "Under these assumptions, the promotion generates positive incremental contribution even after accounting for purchases borrowed from the future. Consider a controlled pilot before scaling.";

        status = "positive";

    } else if (Math.abs(adjustedProfitImpact) <= 0.005) {

        verdict = "Break-even promotion";
        recommendation =
            "The promotion produces no meaningful incremental contribution. Consider whether customer acquisition, retention or another strategic objective justifies the promotion.";

        status = "neutral";

    } else if (promoProfit > baselineProfit) {

        verdict = "The hidden growth illusion";
        recommendation =
            "Short-term contribution improves, but purchases borrowed from the future erase those gains. Consider reducing the discount or targeting customers who are less likely to purchase without an incentive.";

        status = "negative";

    } else if (revenueChange > 0) {

        verdict = "The promotion illusion";
        recommendation =
            "Revenue increases while adjusted contribution declines. The promotion creates the appearance of growth without improving profitability. Test a smaller discount or a more targeted offer.";

        status = "negative";

    } else {

        verdict = "Promotion needs redesign";
        recommendation =
            "The current assumptions do not support a profitable promotion. Reconsider the discount, target audience and expected demand response.";

        status = "negative";
    }

    // Add actionable break-even guidance

    if (baselineMargin > 0 && discount > 0) {

        if (Number.isFinite(breakEvenUplift)) {

            recommendation +=
                ` The estimated break-even sales uplift is ${breakEvenUplift.toFixed(1)}%, assuming the same discount and pull-forward rate.`;

        } else {

            recommendation +=
                " Under these assumptions, no finite sales uplift can offset the discount and displaced future contribution.";
        }
    }

    $("verdict").textContent = verdict;
    $("verdict").className = status;

    $("recommendation").textContent = recommendation;
}

// Clear invalid or outdated results

function clearResults() {

    [
        "revenueChange",
        "profitChange",
        "incrementalUnits",
        "adjustedProfit"
    ].forEach(id => {
        $(id).textContent = "—";
        $(id).className = "";
    });

    $("comparisonTable").innerHTML = "";

    $("verdict").textContent = "Ready to simulate?";
    $("verdict").className = "";

    $("recommendation").textContent =
        "Configure your promotion and run the simulation to evaluate its impact.";
}

// Reset application

function reset() {

    Object.entries(defaults).forEach(([id, value]) => {
        $(id).value = value;
    });

    updateLabels();
    simulate();
}

// Event listeners

["discount", "uplift", "pullForward"].forEach(id => {
    $(id).addEventListener("input", () => {
        updateLabels();
        clearResults();
    });
});

["price", "cost", "volume"].forEach(id => {
    $(id).addEventListener("input", clearResults);
});

$("simulate").addEventListener("click", simulate);
$("reset").addEventListener("click", reset);

// Initialize application

updateLabels();
simulate();
