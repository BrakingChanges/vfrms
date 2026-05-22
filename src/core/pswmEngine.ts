import type { PswmInput, PswmResult, PswmRiskLevel } from '../types';

export class PswmEngine {
  /**
   * Calculates the exact Prior Sleep-Wake Score and extracts mandated controls.
   * Processes the strict discrete tiers provided in the regulatory text.
   */
  public static calculateScore(input: PswmInput): PswmResult {
    const { sleep24, sleep48, predictedHoursAwake } = input;
    let score = 0;

    // Step 1: Sleep in prior 24 hours (*)
    if (sleep24 < 3) {
      score += 12;
    } else if (sleep24 >= 3 && sleep24 < 4) {
      score += 8;
    } else if (sleep24 >= 4 && sleep24 < 5) {
      score += 4;
    } else {
      score += 0; // 5+ hours
    }

    // Step 2: Sleep in prior 48 hours (*)
    if (sleep48 <= 8) {
      score += 8;
    } else if (Math.floor(sleep48) === 9) {
      score += 6;
    } else if (Math.floor(sleep48) === 10) {
      score += 4;
    } else if (Math.floor(sleep48) === 11) {
      score += 2;
    } else {
      score += 0; // 12+ hours
    }

    // Step 3: Predicted hours awake since last sleep until end of duty (**)
    // If sleep hours in Step 2 are more than hours awake, score = 0.
    // If less, add 1 point per hour awake more than sleep in Step 2.
    if (predictedHoursAwake > sleep48) {
      const excessWakefulness = predictedHoursAwake - sleep48;
      // Using floor to capture completed excess hours awake
      score += Math.floor(excessWakefulness);
    }

    return this.evaluateRiskLevel(score);
  }

  /**
   * Maps the raw total points tally to the strict regulatory controls from Section (c)
   */
  private static evaluateRiskLevel(score: number): PswmResult {
    let riskLevel: PswmRiskLevel = 'Acceptable';
    let approvedControls: string[] = [];
    let severityClass: PswmResult['severityClass'] = 'status-acceptable';

    if (score === 0) {
      riskLevel = 'Acceptable';
      approvedControls = [
        'No additional controls necessary except in the presence of higher-level indicators of fatigue (i.e. symptoms, errors, or incidents).'
      ];
      severityClass = 'status-acceptable';
    } else if (score >= 1 && score <= 4) {
      riskLevel = 'Minor';
      approvedControls = [
        'Inform line supervisor and document in daily logbook.',
        'Self-monitor for fatigue-related symptoms.',
        'Apply individual controls such as strategic use of caffeine, task rotation, working in pairs, additional rest breaks.'
      ];
      severityClass = 'status-minor';
    } else if (score >= 5 && score <= 8) {
      riskLevel = 'Moderate';
      approvedControls = [
        'Inform local manager and document in a fatigue report.',
        'Implement additional fatigue controls such as task reallocation, napping, and increased level of peer and supervisory monitoring.'
      ];
      severityClass = 'status-moderate';
    } else {
      // 9+ points
      riskLevel = 'Significant';
      approvedControls = [
        'Call manager before driving to work.',
        'Document in a fatigue report on next work shift.',
        'Do not engage in safety-critical tasks (including driving to work).',
        'Do not return to work until sufficiently rested as per sleep/time awake rules.'
      ];
      severityClass = 'status-significant';
    }

    return {
      totalScore: score,
      riskLevel,
      approvedControls,
      severityClass
    };
  }
}
