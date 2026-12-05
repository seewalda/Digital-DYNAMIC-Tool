/**
 * Datenübertragung an SoSci Survey.
 *
 * Läuft MyPECAN in einem iframe (z. B. auf einer SoSci-Fragebogenseite), wird der aktuelle
 * Stand per postMessage an die umgebende Seite geschickt. Dort schreibt ein kleines Skript
 * die Werte in versteckte SoSci-Variablen (siehe sosci/mypecan-einbettung.html).
 * Als eigenständige Website (nicht eingebettet) wird nichts gesendet.
 */

import { createExportData } from './dataValidation';
import { calculateNetworkAnalysis, getTherapyOrder } from './networkAnalysis';

// Nur diese Seite darf die Daten empfangen. Für einen anderen SoSci-Server beim Build
// NEXT_PUBLIC_SOSCI_ORIGIN setzen (z. B. "https://umfragen.uni-beispiel.de").
const SOSCI_ORIGIN = process.env.NEXT_PUBLIC_SOSCI_ORIGIN || 'https://www.soscisurvey.de';

// Schritt, ab dem die Ergebnisse angezeigt wurden (FinalResult)
const RESULTS_STEP = 8;

export function isEmbedded() {
    try {
        return typeof window !== 'undefined' && window.parent !== window;
    } catch {
        return true; // Zugriff verweigert = in fremdem Frame
    }
}

/**
 * Baut die Daten für SoSci.
 * @param {object} formData
 * @param {array} connections
 * @param {number} currentStep
 * @param {number} maxStepReached - höchster bisher erreichter Schritt (-1 … 8)
 */
export function buildSoSciPayload(formData, connections, currentStep, maxStepReached) {
    const payload = {
        json: JSON.stringify(createExportData(formData, connections, currentStep)),
        lastStep: String(maxStepReached),
        therapy1: '',
        therapy2: '',
        therapy3: '',
        scores: '',
    };

    // Auswertung erst übertragen, wenn die Ergebnisseite erreicht wurde
    if (maxStepReached < RESULTS_STEP) return payload;

    const analysis = calculateNetworkAnalysis(formData, connections);
    const { uniqueScores, highestRanked, middleRanked, lowestRanked } = getTherapyOrder(analysis);

    // Gleiche Reihenfolge wie auf der Ergebnisseite angezeigt
    const join = (list) => list.join(' / ');
    payload.therapy1 = join(highestRanked);
    if (uniqueScores.length === 2) payload.therapy2 = join(lowestRanked);
    if (uniqueScores.length === 3) {
        payload.therapy2 = join(middleRanked);
        payload.therapy3 = join(lowestRanked);
    }

    payload.scores = JSON.stringify(
        analysis.map((r) => ({
            reaction: r.fullName,
            frequency: r.frequency,
            centrality: r.centrality,
            rankFrequency: r.rankFrequency,
            rankCentrality: r.rankCentrality,
            overallScore: r.overallScore,
        }))
    );

    return payload;
}

export function sendToSoSci(payload) {
    if (!isEmbedded()) return;
    window.parent.postMessage({ source: 'mypecan', version: 1, payload }, SOSCI_ORIGIN);
}
