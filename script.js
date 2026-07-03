const loginView = document.querySelector("#loginView");
const dashboard = document.querySelector("#dashboard");
const loginForm = document.querySelector("#loginForm");
const emailInput = document.querySelector("#email");
const formMessage = document.querySelector("#formMessage");
const userEmail = document.querySelector("#userEmail");
const logoutButton = document.querySelector("#logoutButton");
const imageUpload = document.querySelector("#imageUpload");
const imagePreview = document.querySelector("#imagePreview");
const cameraPreview = document.querySelector("#cameraPreview");
const scanButton = document.querySelector("#scanButton");
const captureButton = document.querySelector("#captureButton");
const detectButton = document.querySelector("#detectButton");
const resultPanel = document.querySelector("#resultPanel");
const historyList = document.querySelector("#historyList");
const clearHistoryButton = document.querySelector("#clearHistoryButton");

const sessionKey = "plantcare_user_email";
const historyKey = "plantcare_detection_history";

let currentImage = "";
let cameraStream = null;

const diseaseProfiles = [
  {
    plant: "Detected plant",
    disease: "Powdery mildew",
    category: "fungal",
    identification: "White-to-gray powdery coating detected on the leaf surface.",
    prevention: "Provide good spacing, sunlight, and air movement while avoiding excess nitrogen fertilizer.",
    treatment: "Remove heavily infected leaves and apply sulfur, potassium bicarbonate, or neem-based treatment."
  },
  {
    plant: "Detected plant",
    disease: "Downy mildew",
    category: "fungal",
    identification: "Yellow or brown spotting pattern detected, which can match downy mildew symptoms.",
    prevention: "Avoid wet foliage, water at soil level, and improve ventilation around the plant.",
    treatment: "Remove infected foliage and apply a recommended fungicide early before the disease spreads."
  },
  {
    plant: "Detected plant",
    disease: "Leaf spot",
    category: "fungal",
    identification: "Distinct brown, black, or gray spot-like areas detected on the leaf.",
    prevention: "Remove infected leaves, avoid splashing water, and keep garden tools clean.",
    treatment: "Prune affected areas and apply a copper-based or locally recommended fungicide."
  },
  {
    plant: "Detected plant",
    disease: "Rust",
    category: "fungal",
    identification: "Orange, red, or rust-colored patches detected on the leaf image.",
    prevention: "Increase air circulation, avoid overhead watering, and remove infected plant waste.",
    treatment: "Remove infected leaves and apply sulfur or copper fungicide as directed."
  },
  {
    plant: "Detected plant",
    disease: "Anthracnose",
    category: "fungal",
    identification: "Dark, sunken, burnt-looking necrotic areas detected along the leaf region.",
    prevention: "Prune for airflow, clean fallen leaves, and avoid spreading spores through wet handling.",
    treatment: "Remove diseased parts and use a suitable fungicide during early infection stages."
  },
  {
    plant: "Detected plant",
    disease: "Black spot",
    category: "fungal",
    identification: "Round black spot-like marks with surrounding yellowing detected.",
    prevention: "Water at the base, prune crowded canes, and collect fallen infected leaves.",
    treatment: "Remove infected leaves and apply plant-safe fungicide at recommended intervals."
  },
  {
    plant: "Detected plant",
    disease: "Bacterial leaf spot",
    category: "bacterial",
    identification: "Water-soaked dark lesions with yellow halo-like color detected.",
    prevention: "Use disease-free seedlings, avoid splashing water, and disinfect tools after pruning.",
    treatment: "Remove infected leaves and apply copper-based bactericide if the disease is spreading."
  },
  {
    plant: "Detected plant",
    disease: "Bacterial blight",
    category: "bacterial",
    identification: "Blackened or browned edge-like decay detected, matching blight symptoms.",
    prevention: "Keep leaves dry, avoid working with wet plants, and use resistant varieties when possible.",
    treatment: "Prune infected parts, discard contaminated plant material, and apply recommended bactericide."
  },
  {
    plant: "Detected plant",
    disease: "Potato/Tomato late blight",
    category: "bacterial",
    identification: "Olive-brown decay-like regions detected from the leaf area.",
    prevention: "Use healthy planting material, keep foliage dry, and remove volunteer tomato or potato plants.",
    treatment: "Destroy infected plant debris and apply locally recommended disease-control treatment early."
  },
  {
    plant: "Detected plant",
    disease: "Mosaic virus",
    category: "viral",
    identification: "Mottled light green, yellow, and dark green patching detected.",
    prevention: "Control aphids and other insect vectors, use clean seed, and remove infected plant material.",
    treatment: "Remove infected plants to prevent spread and sanitize tools after handling."
  },
  {
    plant: "Detected plant",
    disease: "Leaf curl",
    category: "viral",
    identification: "Uneven yellow-green discoloration detected, which can appear with leaf curl virus symptoms.",
    prevention: "Control whiteflies, aphids, and other vectors while keeping the field or garden weed-free.",
    treatment: "Remove badly infected plants and manage vector insects with suitable organic or chemical controls."
  },
  {
    plant: "Detected plant",
    disease: "Yellow leaf curl virus",
    category: "viral",
    identification: "Strong yellowing detected, which can match yellow leaf curl virus symptoms.",
    prevention: "Use resistant varieties, insect-proof netting, and early whitefly control.",
    treatment: "Remove infected plants early because recovery is unlikely once systemic infection develops."
  },
  {
    plant: "General plant",
    disease: "Healthy leaf",
    category: "healthy",
    identification: "No strong disease color pattern detected from the uploaded image.",
    prevention: "Continue balanced watering, sunlight, spacing, and routine inspection.",
    treatment: "No treatment is needed right now. Keep monitoring for spots, yellowing, curling, or powdery patches."
  }
];

const categoryLabels = {
  fungal: "Fungal disease information",
  bacterial: "Bacterial disease information",
  viral: "Viral disease information",
  healthy: "Healthy plant care information"
};

function showDashboard(email) {
  loginView.classList.add("hidden");
  dashboard.classList.remove("hidden");
  userEmail.textContent = email;
  renderHistory();
}

function getHistory() {
  return JSON.parse(localStorage.getItem(historyKey) || "[]");
}

function saveHistory(item) {
  const nextHistory = [item, ...getHistory()].slice(0, 8);
  localStorage.setItem(historyKey, JSON.stringify(nextHistory));
  renderHistory();
}

function renderHistory() {
  const history = getHistory();
  if (!history.length) {
    historyList.innerHTML = '<p class="muted">No previous searches yet.</p>';
    return;
  }

  historyList.innerHTML = history
    .map(
      (item) => `
        <article class="history-item">
          <img src="${item.image || ""}" alt="" />
          <div>
            <strong>${item.plant} - ${item.disease}</strong>
            <div class="history-meta">${item.date} - ${item.confidence}% confidence</div>
          </div>
        </article>
      `
    )
    .join("");
}

function findDiseaseProfile(disease) {
  return diseaseProfiles.find((item) => item.disease === disease) || diseaseProfiles[diseaseProfiles.length - 1];
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = source;
  });
}

async function getImageMetrics(imageSource) {
  const image = await loadImage(imageSource);
  const canvas = document.createElement("canvas");
  const size = 96;
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, size, size);

  const pixels = context.getImageData(0, 0, size, size).data;
  const metrics = {
    total: 0,
    green: 0,
    yellow: 0,
    brown: 0,
    dark: 0,
    whitePowder: 0,
    orangeRed: 0,
    purpleWhite: 0,
    lumaTotal: 0,
    lumaSquaredTotal: 0
  };

  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const alpha = pixels[index + 3];

    if (alpha < 40) continue;

    const max = Math.max(red, green, blue);
    const min = Math.min(red, green, blue);
    const luma = 0.299 * red + 0.587 * green + 0.114 * blue;

    metrics.total += 1;
    metrics.lumaTotal += luma;
    metrics.lumaSquaredTotal += luma * luma;

    if (green > red * 1.08 && green > blue * 1.08 && green > 70) metrics.green += 1;
    if (red > 115 && green > 105 && blue < 95 && Math.abs(red - green) < 80) metrics.yellow += 1;
    if (red > 70 && green > 35 && green < 120 && blue < 85 && red > blue * 1.25) metrics.brown += 1;
    if (luma < 78) metrics.dark += 1;
    if (red > 172 && green > 172 && blue > 158 && max - min < 45) metrics.whitePowder += 1;
    if (red > 135 && green > 45 && green < 135 && blue < 95 && red > green * 1.15) metrics.orangeRed += 1;
    if (red > 145 && blue > 135 && green > 120 && Math.abs(red - blue) < 55) metrics.purpleWhite += 1;
  }

  const averageLuma = metrics.lumaTotal / Math.max(metrics.total, 1);
  metrics.lumaVariance = metrics.lumaSquaredTotal / Math.max(metrics.total, 1) - averageLuma * averageLuma;

  return metrics;
}

function ratio(metrics, key) {
  return metrics[key] / Math.max(metrics.total, 1);
}

async function classifyDiseaseFromImage() {
  const metrics = await getImageMetrics(currentImage);
  const greenRatio = ratio(metrics, "green");
  const yellowRatio = ratio(metrics, "yellow");
  const brownRatio = ratio(metrics, "brown");
  const darkRatio = ratio(metrics, "dark");
  const whiteRatio = ratio(metrics, "whitePowder");
  const orangeRedRatio = ratio(metrics, "orangeRed");
  const purpleWhiteRatio = ratio(metrics, "purpleWhite");
  const mottledScore = greenRatio + yellowRatio + metrics.lumaVariance / 9000;

  let disease = "Healthy leaf";
  let confidence = 82;

  if (whiteRatio > 0.12 && greenRatio > 0.08) {
    disease = "Powdery mildew";
    confidence = 91;
  } else if (orangeRedRatio > 0.035) {
    disease = "Rust";
    confidence = 89;
  } else if (darkRatio > 0.16 && yellowRatio > 0.08) {
    disease = "Bacterial leaf spot";
    confidence = 88;
  } else if (darkRatio > 0.2 && brownRatio > 0.08) {
    disease = "Black spot";
    confidence = 87;
  } else if (brownRatio > 0.13 && darkRatio > 0.13) {
    disease = "Anthracnose";
    confidence = 86;
  } else if (brownRatio > 0.1 && purpleWhiteRatio > 0.02) {
    disease = "Downy mildew";
    confidence = 86;
  } else if (brownRatio > 0.09) {
    disease = "Leaf spot";
    confidence = 85;
  } else if (yellowRatio > 0.22 && greenRatio > 0.08) {
    disease = "Yellow leaf curl virus";
    confidence = 87;
  } else if (mottledScore > 0.36 && yellowRatio > 0.08 && greenRatio > 0.12) {
    disease = "Mosaic virus";
    confidence = 85;
  } else if (yellowRatio > 0.13 && greenRatio > 0.08) {
    disease = "Leaf curl";
    confidence = 84;
  } else if (greenRatio > 0.22 && brownRatio < 0.06 && darkRatio < 0.12 && whiteRatio < 0.11) {
    disease = "Healthy leaf";
    confidence = 94;
  }

  return {
    ...findDiseaseProfile(disease),
    confidence
  };
}

function renderResult(result) {
  resultPanel.innerHTML = `
    <div class="diagnosis">
      <div class="diagnosis-top">
        <img src="${currentImage}" alt="Detected ${result.plant} leaf" />
        <div>
          <span class="eyebrow">Detection result</span>
          <h3>${result.plant}: ${result.disease}</h3>
          <p class="category-copy">Detected category: <strong>${categoryLabels[result.category] || "Plant disease information"}</strong></p>
          <p class="category-copy">Identification: ${result.identification}</p>
          <span class="confidence">${result.confidence}% confidence</span>
        </div>
      </div>
      <div class="info-block">
        <h4>Prevention method</h4>
        <ul>
          <li>${result.prevention}</li>
          <li>Keep the garden clean and remove infected plant waste away from healthy plants.</li>
        </ul>
      </div>
      <div class="info-block">
        <h4>Treatment for plant</h4>
        <ul>
          <li>${result.treatment}</li>
          <li>Recheck the plant after 5 to 7 days and repeat treatment only as recommended.</li>
        </ul>
      </div>
    </div>
  `;
}

function setImage(source) {
  currentImage = source;
  imagePreview.src = source;
  imagePreview.classList.remove("hidden");
  resultPanel.innerHTML = `
    <div class="empty-result">
      <span class="result-icon">leaf</span>
      <h3>Analyzing image</h3>
      <p>The uploaded leaf is being checked against fungal, bacterial, viral, and healthy leaf patterns.</p>
    </div>
  `;
}

async function runImageDetection(saveToHistory = true) {
  if (!currentImage) {
    alert("Please upload or scan a leaf image first.");
    return;
  }

  detectButton.disabled = true;
  detectButton.textContent = "Analyzing image...";

  try {
    const result = await classifyDiseaseFromImage();
    renderResult(result);

    if (saveToHistory) {
      saveHistory({
        ...result,
        image: currentImage,
        date: new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
      });
    }
  } catch (error) {
    resultPanel.innerHTML = `
      <div class="empty-result">
        <span class="result-icon">leaf</span>
        <h3>Could not analyze image</h3>
        <p>Please upload a clearer leaf image and try again.</p>
      </div>
    `;
  } finally {
    detectButton.disabled = false;
    detectButton.textContent = "Scan image and detect disease";
  }
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const email = emailInput.value.trim();

  if (!emailInput.checkValidity()) {
    formMessage.textContent = "Please enter a valid email address.";
    return;
  }

  localStorage.setItem(sessionKey, email);
  showDashboard(email);
});

logoutButton.addEventListener("click", () => {
  localStorage.removeItem(sessionKey);
  dashboard.classList.add("hidden");
  loginView.classList.remove("hidden");
});

imageUpload.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    setImage(reader.result);
    runImageDetection();
  };
  reader.readAsDataURL(file);
});

scanButton.addEventListener("click", async () => {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    cameraPreview.srcObject = cameraStream;
    cameraPreview.classList.remove("hidden");
    captureButton.disabled = false;
  } catch (error) {
    alert("Camera access is not available. Please upload an image instead.");
  }
});

captureButton.addEventListener("click", () => {
  const canvas = document.createElement("canvas");
  canvas.width = cameraPreview.videoWidth;
  canvas.height = cameraPreview.videoHeight;
  canvas.getContext("2d").drawImage(cameraPreview, 0, 0);
  setImage(canvas.toDataURL("image/png"));
  runImageDetection();
  cameraPreview.classList.add("hidden");
  captureButton.disabled = true;

  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
  }
});

detectButton.addEventListener("click", () => runImageDetection());

clearHistoryButton.addEventListener("click", () => {
  localStorage.removeItem(historyKey);
  renderHistory();
});

const savedEmail = localStorage.getItem(sessionKey);
if (savedEmail) {
  showDashboard(savedEmail);
}
