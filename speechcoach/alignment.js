export class AlignmentEngine {
    constructor() {
        this.referenceTokens = [];
        this.currentCoverageIndex = -1; // Index of the last "covered" token
    }

    /**
     * Set the reference text and tokenize it.
     * @param {string} text 
     */
    setReferenceText(text) {
        // Simple whitespace tokenization for MVP, can be improved later
        this.referenceTokens = text.trim().split(/\s+/).map((word, index) => ({
            text: word,
            index: index,
            clean: this.cleanWord(word)
        }));
        this.currentCoverageIndex = -1;
    }

    cleanWord(word) {
        // More robust cleaning: remove all non-alphanumeric except maybe apostrophes within words
        return word.toLowerCase().replace(/[^a-z0-9]/g, "");
    }

    /**
     * Compute alignment between reference and hypothesis using simple matching
     * or Edit Distance (to be implemented in Phase 3).
     */
    computeAlignment(hypothesisText) {
        if (this.referenceTokens.length === 0) return [];
        if (!hypothesisText) return this.getCoverage();

        const hypothesisWords = hypothesisText.trim().split(/\s+/).map(w => this.cleanWord(w));
        
        // Refined Lookahead Matching
        // Search window: Look up to 10 words ahead in the reference text to handle skipped words.
        
        let hypIndex = 0;
        let refIndex = this.currentCoverageIndex + 1;
        const LOOKAHEAD = 10; 

        // Scan through NEW hypothesis words relative to some previous state?
        // Actually, we receive full hypothesis. We should scan from the last covered point.
        // But we must also match hypothesis against it.
        
        // Simplified Strategy for MVP:
        // iterate hypothesis words. If a word matches ref[refIndex], advance refIndex.
        // If it matches ref[refIndex + k] (within lookahead), jump there (user skipped).
        
        // This requires traversing the WHOLE hypothesis each time if we don't track hyp state.
        // AudioController sends FULL transcript.
        // To avoid O(N*M) growing, we can optimize, but for MVP length texts it's fine.
        
        // Reset local scan to last confirmed coverage to re-verify or advance?
        // Monotonicity requires we don't go back.
        // So we start scanning hypothesis from the beginning? No, that's slow.
        // We assume hypothesis appends. 
        // We'll just scan the hypothesis and try to advance the reference pointer.
        // This is strictly greedy.
        
        let localRefIndex = 0; // Start from 0 to verify/re-align full text? 
                               // Or start from currentCoverageIndex?
                               // If we start from currentCoverageIndex, we ignore past hypothesis.
                               // We need to find *where* in hypothesis the currentCoverageIndex ended.
                               
        // Better Strategy: Just restart alignment from 0 for every update.
        // It ensures if correction happens upstream (Whisper change), we reflect it.
        // Monotonicity (FR-007) says "never un-highlight".
        // So we calculate `newCoverageIndex` and only update `this.currentCoverageIndex` if `new > old`.
        
        let candidateCoverageIndex = -1;
        
        for (const hypWord of hypothesisWords) {
            // Try to match next expected word
            let searchStart = candidateCoverageIndex + 1;
            let matchFound = false;
            
            // Lookahead
            for (let offset = 0; offset < LOOKAHEAD; offset++) {
                let targetIdx = searchStart + offset;
                if (targetIdx >= this.referenceTokens.length) break;
                
                if (hypWord === this.referenceTokens[targetIdx].clean) {
                    candidateCoverageIndex = targetIdx;
                    matchFound = true;
                    break; 
                }
            }
        }
        
        if (candidateCoverageIndex > this.currentCoverageIndex) {
            this.currentCoverageIndex = candidateCoverageIndex;
        }

        return this.getCoverage();
    }

    getCoverage() {
        // Return all indices from 0 to currentCoverageIndex
        if (this.currentCoverageIndex < 0) return [];
        return Array.from({length: this.currentCoverageIndex + 1}, (_, i) => i);
    }
    
    reset() {
        this.currentCoverageIndex = -1;
    }
}
