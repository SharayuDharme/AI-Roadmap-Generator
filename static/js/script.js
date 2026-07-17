// ======================================
// AI Study Planner
// ======================================

const form = document.getElementById("plannerForm");
const result = document.getElementById("result");

form.addEventListener("submit", async function (e) {

    e.preventDefault();

    const topic = document.getElementById("topic").value.trim();
    const duration = document.getElementById("duration").value;
    const level = document.getElementById("level").value;
    const hours = document.getElementById("hours").value;
    const goal = document.getElementById("goal").value.trim();
    const learningStyle = document.getElementById("learningStyle").value;
    const targetDate = document.getElementById("targetDate").value;

    // Basic Validation
    if (topic === "") {

        result.innerHTML = `
            <div class="alert alert-danger">
                Please enter a subject.
            </div>
        `;

        return;
    }

    // Disable Button
    const button = form.querySelector("button");

    button.disabled = true;

    button.innerHTML = `
        <span class="spinner-border spinner-border-sm"></span>
        Generating...
    `;

    // Loading Screen
    result.innerHTML = `
        <div class="loading-container text-center">

            <div class="spinner-border text-info" role="status"></div>

            <h4 class="mt-4">
                Gemini AI is creating your roadmap...
            </h4>

            <p class="text-secondary">
                Please wait 2–5 seconds.
            </p>

        </div>
    `;

    try {

        const response = await fetch("/generate", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                topic,
                duration,
                level,
                hours,
                goal,
                learningStyle,
                targetDate

            })

        });

        const data = await response.json();

        if (!response.ok || !data.success) {

            result.innerHTML = `
                <div class="alert alert-danger">

                    <h5>Error</h5>

                    <p>${data.error}</p>

                </div>
            `;

            return;

        }

        // Display AI Response
      // Display AI Response
const html = marked.parse(data.plan);

result.innerHTML = `
<div class="roadmap fade-in">

${html}

</div>
`;

// Save Roadmap
localStorage.setItem("studyRoadmap", result.innerHTML);

// Save history
let history = JSON.parse(localStorage.getItem("history")) || [];

history.unshift({
    topic: topic,
    date: new Date().toLocaleString(),
    roadmap: result.innerHTML
});

// Keep only latest 10 plans
history = history.slice(0, 10);

localStorage.setItem("history", JSON.stringify(history));

loadHistory();

// Increment Total Plans
let plans = Number(localStorage.getItem("plans")) || 0;
plans++;
localStorage.setItem("plans", plans);

// Convert checklist
convertListsToCheckboxes();

// Update progress
updateProgress();

// Update dashboard
updateDashboard();

        // Scroll to Result
        result.scrollIntoView({

            behavior: "smooth"

        });

    }

    catch (error) {

        console.error(error);

        result.innerHTML = `
            <div class="alert alert-danger">

                <h5>Something went wrong.</h5>

                <p>Please check your internet connection or try again.</p>

            </div>
        `;

    }

    finally {

        button.disabled = false;

        button.innerHTML = `
            <i class="bi bi-stars"></i>
            Generate with Gemini AI
        `;

    }

});

// ======================================
// Copy Roadmap
// ======================================

document.getElementById("copyBtn").addEventListener("click", () => {

    const text = document.getElementById("result").innerText;

    if (!text.trim()) {
        alert("Generate a roadmap first.");
        return;
    }

    navigator.clipboard.writeText(text);

    alert("Roadmap copied successfully!");

});


// ======================================
// Print Roadmap
// ======================================

document.getElementById("printBtn").addEventListener("click", () => {

    const content = document.getElementById("result").innerHTML;

    if (!content.trim()) {
        alert("Generate a roadmap first.");
        return;
    }

    const win = window.open("", "", "width=900,height=700");

    win.document.write(`
        <html>
        <head>
            <title>Study Roadmap</title>

            <style>

                body{

                    font-family:Arial;

                    padding:30px;

                    line-height:1.8;

                }

                h1,h2,h3{

                    color:#2563EB;

                }

            </style>

        </head>

        <body>

            ${content}

        </body>

        </html>
    `);

    win.document.close();

    win.print();

});


// ======================================
// Download PDF
// ======================================
document.getElementById("pdfBtn").addEventListener("click", async () => {

    const element = document.getElementById("result");

    const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#0F172A",   // Dark background
        logging: false
    });

    const imgData = canvas.toDataURL("image/jpeg", 1.0);

    const { jsPDF } = window.jspdf;

    const pdf = new jsPDF("p", "mm", "a4");

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const imgWidth = pageWidth;
    const imgHeight = canvas.height * imgWidth / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);

    heightLeft -= pageHeight;

    while (heightLeft > 0) {

        position = heightLeft - imgHeight;

        pdf.addPage();

        pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);

        heightLeft -= pageHeight;
    }

    pdf.save("AI_Study_Roadmap.pdf");

});

function convertListsToCheckboxes() {

    const items = document.querySelectorAll(".roadmap li");

    items.forEach((item, index) => {

        const text = item.innerHTML;

        const checked = localStorage.getItem("task_" + index) === "true";

        item.innerHTML = `
            <label class="task-item">
                <input
                    type="checkbox"
                    class="task-check"
                    data-id="${index}"
                    ${checked ? "checked" : ""}
                >
                ${text}
            </label>
        `;

    });

    document.querySelectorAll(".task-check").forEach(box => {

        box.addEventListener("change", function () {

            localStorage.setItem(
                "task_" + this.dataset.id,
                this.checked
            );

            updateProgress();

        });

    });

}

function updateProgress() {

    const total = document.querySelectorAll(".task-check").length;

    const completed = document.querySelectorAll(".task-check:checked").length;

    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    document.getElementById("progressBar").style.width = percent + "%";

    document.getElementById("progressText").innerText = percent + "%";

    localStorage.setItem("progress", percent);

updateDashboard();

}

window.addEventListener("load", () => {

    const roadmap = localStorage.getItem("studyRoadmap");

    if (roadmap) {

        result.innerHTML = roadmap;

        convertListsToCheckboxes();

        updateProgress();
        updateDashboard();
        loadHistory();

    }

    const progress = localStorage.getItem("progress");

    if (progress) {

        document.getElementById("progressBar").style.width = progress + "%";

        document.getElementById("progressText").innerText = progress + "%";

    }

});

function updateDashboard(){

    const totalTasks =
        document.querySelectorAll(".task-check").length;

    const completed =
        document.querySelectorAll(".task-check:checked").length;

    let plans =
        Number(localStorage.getItem("plans")) || 0;

    document.getElementById("totalPlans").innerText = plans;

    document.getElementById("completedTasks").innerText = completed;

    let percent = 0;

    if(totalTasks>0){

        percent = Math.round(completed/totalTasks*100);

    }

    document.getElementById("overallProgress").innerText =
        percent + "%";

}

function loadHistory(){

    const historyList = document.getElementById("historyList");

    const history = JSON.parse(localStorage.getItem("history")) || [];

    if(history.length === 0){

        historyList.innerHTML = `
            <p class="text-secondary">
                No study plans yet.
            </p>
        `;

        return;
    }

    historyList.innerHTML = "";

    history.forEach((item,index)=>{

        historyList.innerHTML += `

        <div class="history-item" onclick="openHistory(${index})">

            <strong>${item.topic}</strong>

            <br>

            <small>${item.date}</small>

        </div>

        `;

    });

}
function openHistory(index){

    const history = JSON.parse(localStorage.getItem("history")) || [];

    result.innerHTML = history[index].roadmap;

    convertListsToCheckboxes();

    updateProgress();

}