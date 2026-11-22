#!/usr/bin/env python3
"""Derived measures for the paper, computed from the aggregated exports.

Reads media/Aggregated/all_*.csv (produced by `npm run aggregate`) and writes one
tidy file per participant x condition with the measures the 2x2 analysis needs but
that the app does not store:

  d' and criterion C   signal-detection sensitivity and response bias over the rule
                       judgements. Accuracy alone cannot tell "stopped seeing the
                       breaches" apart from "shifted the threshold"; interruptions
                       plausibly do the second, and that is the interesting result.

  IES and RCS          speed-accuracy composites with a standard definition, in
                       milliseconds. Case_Performance in the app divides accuracy by
                       whole seconds with a 1s floor, which makes it mostly a speed
                       measure; it stays as the leaderboard score.

  calibration          within-participant correlation between the 1-9 mental-effort
                       rating and the accuracy actually achieved. Do interruptions
                       also degrade awareness of one's own performance?

  resumption lag       mean time to the first mark after coming back, against the
                       opening latency of uninterrupted cases as a baseline.

Usage:
    python scripts/analysis-metrics.py [--in media/Aggregated] [--out media/Analysis]

Only needs the standard library.
"""
import argparse
import csv
import math
import os
import statistics
from collections import defaultdict

CONDITIONS = ["E_NI", "E_I", "D_NI", "D_I"]


def read_csv(path):
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def num(value, default=None):
    try:
        if value is None or value == "":
            return default
        return float(value)
    except (TypeError, ValueError):
        return default


def inverse_normal_cdf(p):
    """z for a probability. Acklam's rational approximation, |error| < 1.15e-9."""
    if not 0.0 < p < 1.0:
        raise ValueError("p must be in (0, 1)")
    a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02,
         1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00]
    b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02,
         6.680131188771972e+01, -1.328068155288572e+01]
    c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00,
         -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00]
    d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00,
         3.754408661907416e+00]
    plow, phigh = 0.02425, 1 - 0.02425
    if p < plow:
        q = math.sqrt(-2 * math.log(p))
        return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / \
               ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    if p > phigh:
        q = math.sqrt(-2 * math.log(1 - p))
        return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / \
                ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    q = p - 0.5
    r = q * q
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / \
           (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)


def sdt(hits, misses, false_alarms, correct_rejections):
    """d' and criterion C with the log-linear correction.

    A participant who catches every breach would give a hit rate of 1, whose z is
    infinite. The log-linear correction (add 0.5 to each count, 1 to each total)
    keeps every cell finite and is the usual choice for this kind of design.
    """
    signal = hits + misses
    noise = false_alarms + correct_rejections
    if signal == 0 or noise == 0:
        return None, None, None, None
    hit_rate = (hits + 0.5) / (signal + 1)
    fa_rate = (false_alarms + 0.5) / (noise + 1)
    z_hit = inverse_normal_cdf(hit_rate)
    z_fa = inverse_normal_cdf(fa_rate)
    d_prime = z_hit - z_fa
    criterion = -0.5 * (z_hit + z_fa)
    return d_prime, criterion, hit_rate, fa_rate


def pearson(xs, ys):
    pairs = [(x, y) for x, y in zip(xs, ys) if x is not None and y is not None]
    if len(pairs) < 3:
        return None
    xs2 = [p[0] for p in pairs]
    ys2 = [p[1] for p in pairs]
    if len(set(xs2)) < 2 or len(set(ys2)) < 2:
        return None
    mx, my = statistics.mean(xs2), statistics.mean(ys2)
    num_ = sum((x - mx) * (y - my) for x, y in pairs)
    den = math.sqrt(sum((x - mx) ** 2 for x in xs2) * sum((y - my) ** 2 for y in ys2))
    return num_ / den if den else None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--in", dest="src", default=os.path.join("media", "Aggregated"))
    parser.add_argument("--out", dest="out", default=os.path.join("media", "Analysis"))
    args = parser.parse_args()

    cases = [r for r in read_csv(os.path.join(args.src, "all_cases.csv"))
             if r.get("Phase") == "EXPERIMENTAL"]
    if not cases:
        raise SystemExit(
            f"No experimental cases in {args.src}. Run `npm run aggregate` first."
        )
    os.makedirs(args.out, exist_ok=True)

    by_cell = defaultdict(list)
    for row in cases:
        by_cell[(row["Participant_ID"], row["Condition"])].append(row)

    out_rows = []
    for (participant, condition), rows in sorted(by_cell.items()):
        hits = sum(int(num(r["Hits"], 0)) for r in rows)
        misses = sum(int(num(r["Misses"], 0)) for r in rows)
        false_alarms = sum(int(num(r["False_Alarms"], 0)) for r in rows)
        correct_rejections = sum(int(num(r["Correct_Rejections"], 0)) for r in rows)
        d_prime, criterion, hit_rate, fa_rate = sdt(hits, misses, false_alarms, correct_rejections)

        accuracies = [num(r["Case_Accuracy"]) for r in rows]
        times_ms = [num(r["TimeSpent_Ms"]) for r in rows]
        valid = [(a, t) for a, t in zip(accuracies, times_ms) if a is not None and t]
        mean_accuracy = statistics.mean([a for a, _ in valid]) if valid else None
        mean_time = statistics.mean([t for _, t in valid]) if valid else None

        # Inverse efficiency: time per unit of accuracy. Undefined at zero accuracy.
        ies = mean_time / mean_accuracy if mean_accuracy else None
        # Rate-correct score: correct rules per second of work in the cell.
        total_correct = sum(num(r["Correct_Rules_Count"], 0) for r in rows)
        total_time_s = sum(t for _, t in valid) / 1000 if valid else 0
        rcs = total_correct / total_time_s if total_time_s else None

        calibration = pearson(
            [num(r["Mental_Effort"]) for r in rows],
            accuracies,
        )

        lags = [num(r["Resumption_Lag_Ms"]) for r in rows]
        lags = [v for v in lags if v is not None]
        first_actions = [num(r["First_Action_Ms"]) for r in rows
                         if r.get("Interrupted") == "FALSE"]
        first_actions = [v for v in first_actions if v is not None]

        out_rows.append({
            "Participant_ID": participant,
            "Condition": condition,
            "Difficulty": rows[0].get("Difficulty", ""),
            "Interruption": rows[0].get("Interruption", ""),
            # Counterbalancing factor (ADR 0003): every case of a cell shares it, and the case set.
            "Version": rows[0].get("Version", ""),
            "Case_Set": rows[0].get("Case_Set", ""),
            "N_Cases": len(rows),
            "Hits": hits, "Misses": misses,
            "False_Alarms": false_alarms, "Correct_Rejections": correct_rejections,
            "Hit_Rate": round(hit_rate, 4) if hit_rate is not None else "",
            "FA_Rate": round(fa_rate, 4) if fa_rate is not None else "",
            "d_prime": round(d_prime, 4) if d_prime is not None else "",
            "criterion_C": round(criterion, 4) if criterion is not None else "",
            "Mean_Rule_Accuracy": round(mean_accuracy, 4) if mean_accuracy is not None else "",
            "Mean_Time_Ms": round(mean_time) if mean_time is not None else "",
            "IES_Ms": round(ies) if ies is not None else "",
            "RCS_Correct_Per_Sec": round(rcs, 4) if rcs is not None else "",
            "Calibration_r": round(calibration, 4) if calibration is not None else "",
            "Mean_Resumption_Lag_Ms": round(statistics.mean(lags)) if lags else "",
            "Mean_First_Action_Ms_Uninterrupted": round(statistics.mean(first_actions)) if first_actions else "",
            "Mark_Revisions": sum(int(num(r.get("Mark_Revisions"), 0)) for r in rows),
        })

    target = os.path.join(args.out, "derived_measures.csv")
    with open(target, "w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(out_rows[0].keys()))
        writer.writeheader()
        writer.writerows(out_rows)

    participants = len({r["Participant_ID"] for r in out_rows})
    print(f"{len(out_rows)} rows ({participants} participants x condition) -> {target}\n")

    header = f'{"Condition":<10}{"n":>4}{"d prime":>10}{"C":>9}{"Rule acc":>10}{"Time ms":>10}{"Resump ms":>11}'
    print(header)
    print("-" * len(header))
    for condition in CONDITIONS:
        group = [r for r in out_rows if r["Condition"] == condition]
        if not group:
            continue

        def avg(key):
            values = [r[key] for r in group if r[key] != ""]
            return statistics.mean(values) if values else None

        def fmt(value, digits=2):
            return f"{value:.{digits}f}" if value is not None else "-"

        print(f'{condition:<10}{len(group):>4}{fmt(avg("d_prime")):>10}{fmt(avg("criterion_C")):>9}'
              f'{fmt(avg("Mean_Rule_Accuracy"), 3):>10}{fmt(avg("Mean_Time_Ms"), 0):>10}'
              f'{fmt(avg("Mean_Resumption_Lag_Ms"), 0):>11}')

    print("\nd' up = better discrimination of breached rules.")
    print("C > 0 = conservative (reluctant to flag); C < 0 = liberal (flags readily).")


if __name__ == "__main__":
    main()
