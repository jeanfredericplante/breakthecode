class ScrambledWorksheet {
    constructor() {
        this.opsList = ['divide', 'subtract', 'add', 'multiply'];
    }

    getDecoderList(charSet, maxOpRes = 300) {
        const numList = [];
        const charArray = Array.from(charSet);
        
        while (numList.length < charArray.length) {
            const r = Math.floor(Math.random() * maxOpRes) + 1;
            if (!numList.includes(r)) {
                numList.push(r);
            }
        }
        
        const decoderRing = {};
        charArray.forEach((c, index) => {
            decoderRing[c] = numList[index];
        });
        return decoderRing;
    }

    sentenceWriting(sentence, decoderRing) {
        const sentenceCoded = [];
        let sWord = [];
        for (const c of sentence) {
            if (c === " ") {
                sentenceCoded.push(sWord);
                sWord = [];
            } else {
                if (decoderRing[c] !== undefined) {
                    sWord.push(decoderRing[c]);
                } else {
                    console.warn(`${c} not found in decoder ring`);
                }
            }
        }
        sentenceCoded.push(sWord);
        return sentenceCoded;
    }

    groupedByLine(sentenceCoded, maxCharLine = 10) {
        let cline = [];
        const arrayToWrite = [];
        
        for (const w of sentenceCoded) {
            const currentLineLen = cline.reduce((sum, wc) => {
                return sum + (Array.isArray(wc) ? wc.length : 1); // wc is word (array) or space (string, len 1)
            }, 0);
            
            // w is an array of numbers (a word)
            if ((currentLineLen + w.length) >= maxCharLine) {
                arrayToWrite.push(cline);
                cline = [];
            }
            cline.push(w);
            cline.push(" ");
        }
        arrayToWrite.push(cline);
        return arrayToWrite;
    }

    isPrime(num) {
        if (num <= 1) return false;
        for (let i = 2, s = Math.sqrt(num); i <= s; i++) {
            if (num % i === 0) return false;
        }
        return num > 1;
    }

    generateOperations(decoderRing, ops = ['multiply', 'add', 'divide', 'subtract']) {
        const calcDict = {};
        
        for (const [c, v] of Object.entries(decoderRing)) {
            let o;
            if (this.isPrime(v) || v === 1) {
                const safeOps = ['add', 'subtract'];
                o = safeOps[Math.floor(Math.random() * safeOps.length)];
            } else {
                o = ops[Math.floor(Math.random() * ops.length)];
            }
            
            let operationStr = "";
            let a, b;
            
            if (o === "multiply") {
                let invalidOperation = true;
                while (invalidOperation) {
                    a = Math.floor(Math.random() * v) + 1;
                    const rem = v % a;
                    if (rem === 0 && a > 1) {
                        invalidOperation = false;
                    }
                     // Safety break to prevent infinite loops for primes (though isPrime check handles this)
                     // or numbers with few factors if logic is flawed.
                     // Logic seems fine for composite numbers.
                }
                b = Math.max(v / a, a / v); // Actually v / a since v % a == 0 means v >= a usually? if a > v then v%a = v. 
                // if v=10. a=2. rem=0. b=5.
                // if v=10. a=5. rem=0. b=2.
                // if v=10. a=10. rem=0. but loop condition a > 1.
                // Wait, if v is prime, it has no factors > 1 and < v.
                // So the isPrime check is crucial.
                
                b = v / a;
                calcDict[c] = `${a} x ${b} = `;
            } else if (o === "divide") {
                let invalidOperation = true;
                while (invalidOperation) {
                    a = Math.floor(Math.random() * v) + 1;
                    // Python: invalid_operation = (v * a > 1000) or (a == 1)
                    invalidOperation = (v * a > 1000) || (a === 1);
                }
                calcDict[c] = `${v * a} / ${a} = `;
            } else if (o === "add") {
                a = Math.floor(Math.random() * v) + 1;
                calcDict[c] = `${v - a} + ${a} = `;
            } else if (o === "subtract") {
                a = Math.floor(Math.random() * v) + 1;
                calcDict[c] = `${v + a} - ${a} = `;
            } else {
                console.error(`error, op ${o} not found`);
            }
        }
        return calcDict;
    }

    generateWorksheet(textToScramble, difficulty = "medium") {
        const maxNumber = this.getDifficultyMaxNumber(difficulty);
        const ops = this.getDifficultyOps(difficulty);

        textToScramble = textToScramble.toUpperCase();
        const charSet = new Set(textToScramble.split(''));
        charSet.delete(' ');

        const decoderRing = this.getDecoderList(charSet, maxNumber);
        const sentenceCoded = this.sentenceWriting(textToScramble, decoderRing);
        const codeArray = this.groupedByLine(sentenceCoded);
        const operationsDict = this.generateOperations(decoderRing, ops);

        return {
            decoderRing,
            codeArray,
            operationsDict
        };
    }
    
    getDifficultyMaxNumber(level) {
        switch(level) {
            case "easy": return 20;
            case "easyish": return 40;
            case "medium": return 100;
            case "hard": return 100;
            case "extra hard": return 300;
            default: return 100;
        }
    }

    getDifficultyOps(level) {
        switch(level) {
            case "easy": return ['add'];
            case "easyish": return ['subtract', 'add'];
            case "medium": return ['subtract', 'add'];
            case "hard": return ['divide', 'subtract', 'add', 'multiply'];
            case "extra hard": return ['divide', 'subtract', 'add', 'multiply'];
            default: return ['subtract', 'add'];
        }
    }
}

// PDF Generation Logic using jsPDF
async function generatePDF(text, difficulty) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'letter'
    });

    const worksheet = new ScrambledWorksheet();
    const data = worksheet.generateWorksheet(text, difficulty);
    
    const operationsDict = data.operationsDict;
    const codeArray = data.codeArray;

    // Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(25);
    doc.text("Break the code!", 105, 15, { align: "center" });

    // Write Operations (Key)
    doc.setFont("courier", "normal");
    doc.setFontSize(14);
    
    let y = 30;
    let col = "left";
    const cellLength = 60;
    
    for (const [char, op] of Object.entries(operationsDict)) {
        if (y > 250) { // New page if key is too long
            doc.addPage();
            y = 20;
        }

        if (col === "left") {
            // op
            doc.text(op, 40, y, { align: "center" });
            // char
            doc.text(char, 80, y, { align: "center" });
            
            col = "right";
        } else {
             // op
             doc.text(op, 150, y, { align: "center" });
             // char
             doc.text(char, 190, y, { align: "center" });

             col = "left";
             y += 10;
        }
    }

    // Write Puzzle Lines
    // Calculate segments for layout
    // segments = max([sum([len(wc) for wc in cline]) for cline in code_array])
    let maxSegments = 0;
    for (const line of codeArray) {
        let lineLen = 0;
        for (const item of line) {
            lineLen += (Array.isArray(item) ? item.length : 1);
        }
        if (lineLen > maxSegments) maxSegments = lineLen;
    }

    y = Math.max(y + 20, 110); // Start puzzle below key or at least at 110
    
    const pageWidth = 216; // Letter width in mm (approx)
    const margin = 20;
    const usableWidth = pageWidth - (2 * margin);
    const distanceBetweenCells = usableWidth / maxSegments;
    const cellLengthDraw = (2/3) * distanceBetweenCells;

    doc.setFontSize(12);

    for (const line of codeArray) {
        if (y > 250) {
            doc.addPage();
            y = 30;
        }

        let currentX = margin;
        const yTextOffset = 8;

        for (const wordOrSpace of line) {
            if (wordOrSpace === " ") {
                // Space
                 currentX += distanceBetweenCells;
            } else {
                // Word (array of numbers)
                for (const num of wordOrSpace) {
                    // Draw line
                    doc.line(currentX, y, currentX + cellLengthDraw, y); // Bottom line? No, python uses Border "B"
                    // In python: cell(..., border="B") means bottom border.
                    // The text is below the line?
                    // Python:
                    // self.cell(cell_length,cell_length, border="B",align="C") -> draws box with bottom border? No, just bottom border.
                    // self.set_xy(current_x,y+y_text_offset)
                    // self.cell(..., txt=str(c), ...)
                    // So text is BELOW the line? y_text_offset = +12.
                    
                    // Let's assume line is at y, text is at y + offset.
                    doc.text(String(num), currentX + (cellLengthDraw/2), y + yTextOffset, { align: "center" });
                    
                    currentX += distanceBetweenCells;
                }
            }
        }
        y += 23;
    }

    // Output
    doc.save("break_the_code.pdf");
}
