"use server"

interface FormData {
  schoolName: string
  parish: string
  curriculum: string[]
  educationType: string[]
  additionalEducation: string
  faceToFaceDuration: string
  hasTechDepartment: string
  onlineInterest: string
  onlineKnowledge: string
  hasOrganizedDepartment: string
  deliveryMethod: string
}

const BOT_TOKEN = "8245950965:AAEvNU0zQ8UtBQxhBXkbIMj28gqaDydotkI"

// To add more users:
// 1. Each user must first start a conversation with the bot by sending /start
// 2. Get their chat ID from the bot
// 3. Add the chat ID to this array as a string
const CHAT_IDS = [
  "5563466567", // Original working user
  // Add more chat IDs here after users have started the bot
]

export async function sendToTelegram(formData: FormData) {
  try {
    // Format curriculum
    const curriculumText = formData.curriculum
      .map((c) => (c === "union" ? "በሰ/ት/ቤት አንድነት ካሪኩለም" : "በራሳቸው በተቀረፁ ካሪኩለም"))
      .join(", ")

    // Format education type
    const educationTypeMap: Record<string, string> = {
      regular: "ቋሚ መደበኛ",
      short: "አጫጭር ኮርስ",
      distance: "የርቀት",
    }
    const educationTypeText = formData.educationType.map((e) => educationTypeMap[e] || e).join(", ")

    // Format knowledge level
    const knowledgeMap: Record<string, string> = {
      none: "በጣም ትንሽ",
      little: "ትንሽ",
      moderate: "መካከለኛ",
      good: "ጥሩ",
      expert: "በጣም ጥሩ",
    }

    // Create formatted message
    const message = `
🏛️ *የሰንበት ት/ቤት መረጃ*

📋 *1. የሰንበት ት/ቤቱ ስም እና ደብር*
   • ስም: ${formData.schoolName}
   • ደብር: ${formData.parish}

📚 *2. ስርዓተ ትምህርት*
   ${curriculumText}

🎓 *3. የትምህርት አይነት*
   ${educationTypeText}
   ${formData.additionalEducation ? `   • ተጨማሪ: ${formData.additionalEducation}` : ""}

⏱️ *4. የፊዚካል ትምህርት ጊዜ*
   ${formData.faceToFaceDuration}

💻 *5. ቴክኖሎጂ ትስስር ክፍል*
   ${formData.hasTechDepartment === "yes" ? "አዎ ✅" : "አይደለም ❌"}

🌐 *6. የኦንላይን ኮርስ ፍላጎት*
   ${formData.onlineInterest === "yes" ? "አዎ ✅" : "አይደለም ❌"}

📊 *7. ስለ ኦንላይን ኮርስ እውቀት*
   ${knowledgeMap[formData.onlineKnowledge] || formData.onlineKnowledge}

🏢 *8. የተደራጀ ክፍል*
   ${formData.hasOrganizedDepartment === "yes" ? "አዎ ✅" : "አይደለም ❌"}

📡 *9. ለራቁ አባላት የማስተላለፊያ መንገድ*
   ${formData.deliveryMethod}

━━━━━━━━━━━━━━━━━━━━
📅 ${new Date().toLocaleString("am-ET", { timeZone: "Africa/Addis_Ababa" })}
    `.trim()

    const sendPromises = CHAT_IDS.map(async (chatId) => {
      try {
        const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            parse_mode: "Markdown",
          }),
        })

        const data = await response.json()

        if (!response.ok) {
          console.error(`[v0] Failed to send to chat ID ${chatId}:`, data)
          return { chatId, success: false, error: data.description }
        }

        console.log(`[v0] Successfully sent to chat ID ${chatId}`)
        return { chatId, success: true }
      } catch (error) {
        console.error(`[v0] Error sending to chat ID ${chatId}:`, error)
        return { chatId, success: false, error: String(error) }
      }
    })

    const results = await Promise.all(sendPromises)

    const successCount = results.filter((r) => r.success).length
    const failedCount = results.length - successCount

    console.log(`[v0] Telegram send results: ${successCount}/${results.length} successful`)
    results.forEach((result) => {
      if (!result.success) {
        console.error(`[v0] Failed chat ID ${result.chatId}: ${result.error}`)
      }
    })

    if (successCount === 0) {
      throw new Error("Failed to send message to any Telegram user")
    }

    return {
      success: true,
      data: {
        total: CHAT_IDS.length,
        successful: successCount,
        failed: failedCount,
      },
    }
  } catch (error) {
    console.error("[v0] Error sending to Telegram:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}
