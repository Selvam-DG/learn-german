import { apiRequest, createQueryString } from "./client";

export async function getCefrLevels() {
    return apiRequest("/cefr_tests/levels");
    
}

export async function startCefrTest(level) {
    return apiRequest("/cefr_tests/start",{
        method: "POST",
        body: JSON.stringify({level}),
    });
}


export async function submitCefrTest(answers) {
  return apiRequest("/cefr_tests/submit", {
    method: "POST",
    body: JSON.stringify({ answers }),
  });
}