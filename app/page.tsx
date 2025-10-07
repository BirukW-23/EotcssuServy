  "use client"

import { useState, useEffect, useRef } from "react"
import { ChevronLeft, ChevronRight, Send, CheckCircle2, AlertCircle, Sparkles, Save, Sun, Moon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import Image from "next/image"
import { sendToTelegram } from "./actions/telegram"

export default function SurveyPage() {
  const [currentStep, setCurrentStep] = useState(0)
  const [direction, setDirection] = useState<"left" | "right">("right")
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set())
  const [errors, setErrors] = useState<Record<number, string>>({})
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)
  const [theme, setTheme] = useState<"light" | "dark">("light")
  const formRef = useRef<HTMLDivElement>(null)

  const [formData, setFormData] = useState({
    schoolName: "",
    parish: "",
    curriculum: [] as string[],
    educationType: [] as string[],
    additionalEducation: "",
    faceToFaceDuration: "",
    hasTechDepartment: "",
    onlineInterest: "",
    onlineKnowledge: "",
    hasOrganizedDepartment: "",
    deliveryMethod: "",
  })

  const totalSteps = 9

  useEffect(() => {
    const savedTheme = localStorage.getItem("ethiopian-orthodox-survey-theme") as "light" | "dark" | null
    if (savedTheme) {
      setTheme(savedTheme)
    }
  }, [])

  useEffect(() => {
    localStorage.setItem("ethiopian-orthodox-survey-theme", theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"))
  }

  useEffect(() => {
    const savedData = localStorage.getItem("ethiopian-orthodox-survey")
    const savedStep = localStorage.getItem("ethiopian-orthodox-survey-step")
    const savedCompleted = localStorage.getItem("ethiopian-orthodox-survey-completed")

    if (savedData) {
      setFormData(JSON.parse(savedData))
      setLastSaved(new Date(localStorage.getItem("ethiopian-orthodox-survey-timestamp") || Date.now()))
    }
    if (savedStep) {
      setCurrentStep(Number.parseInt(savedStep))
    }
    if (savedCompleted) {
      setCompletedSteps(new Set(JSON.parse(savedCompleted)))
    }
  }, [])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      localStorage.setItem("ethiopian-orthodox-survey", JSON.stringify(formData))
      localStorage.setItem("ethiopian-orthodox-survey-step", currentStep.toString())
      localStorage.setItem("ethiopian-orthodox-survey-completed", JSON.stringify(Array.from(completedSteps)))
      localStorage.setItem("ethiopian-orthodox-survey-timestamp", new Date().toISOString())
      setLastSaved(new Date())
    }, 1000)

    return () => clearTimeout(timeoutId)
  }, [formData, currentStep, completedSteps])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey && currentStep < totalSteps - 1) {
        e.preventDefault()
        if (validateStep(currentStep)) {
          handleNext()
        }
      } else if (e.key === "Enter" && e.shiftKey && currentStep > 0) {
        e.preventDefault()
        handlePrevious()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [currentStep, formData])

  const validateStep = (step: number): boolean => {
    let error = ""

    switch (step) {
      case 0:
        if (!formData.schoolName.trim()) error = "እባክዎ የሰንበት ት/ቤት ስም ያስገቡ"
        else if (!formData.parish.trim()) error = "እባክዎ ደብር ያስገቡ"
        break
      case 1:
        if (formData.curriculum.length === 0) error = "እባክዎ ቢያንስ አንድ ስርዓተ ትምህርት ይምረጡ"
        break
      case 2:
        if (formData.educationType.length === 0) error = "እባክዎ ቢያንስ አንድ የትምህርት አይነት ይምረጡ"
        break
      case 3:
        if (!formData.faceToFaceDuration.trim()) error = "እባክዎ የትምህርት ጊዜ ያስገቡ"
        break
      case 4:
        if (!formData.hasTechDepartment) error = "እባክዎ መልስ ይምረጡ"
        break
      case 5:
        if (!formData.onlineInterest) error = "እባክዎ መልስ ይምረጡ"
        break
      case 6:
        if (!formData.onlineKnowledge) error = "እባክዎ መልስ ይምረጡ"
        break
      case 7:
        if (!formData.hasOrganizedDepartment) error = "እባክዎ መልስ ይምረጡ"
        break
      case 8:
        if (!formData.deliveryMethod.trim()) error = "እባክዎ መልስዎን ያስገቡ"
        break
    }

    if (error) {
      setErrors((prev) => ({ ...prev, [step]: error }))
      return false
    } else {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[step]
        return newErrors
      })
      return true
    }
  }

  const handleNext = () => {
    if (currentStep < totalSteps - 1 && validateStep(currentStep)) {
      setCompletedSteps((prev) => new Set(prev).add(currentStep))
      setDirection("right")
      setCurrentStep(currentStep + 1)
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  const handlePrevious = () => {
    if (currentStep > 0) {
      setDirection("left")
      setCurrentStep(currentStep - 1)
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return

    setIsSubmitting(true)

    const result = await sendToTelegram(formData)

    if (!result.success) {
      // Show error to user
      setErrors((prev) => ({ ...prev, [currentStep]: "መረጃ መላክ አልተሳካም። እባክዎ እንደገና ይሞክሩ።" }))
      setIsSubmitting(false)
      return
    }

    console.log("Form submitted successfully to Telegram:", result)

    // Clear localStorage
    localStorage.removeItem("ethiopian-orthodox-survey")
    localStorage.removeItem("ethiopian-orthodox-survey-step")
    localStorage.removeItem("ethiopian-orthodox-survey-completed")
    localStorage.removeItem("ethiopian-orthodox-survey-timestamp")

    setIsSubmitting(false)
    setIsSubmitted(true)
    setShowConfetti(true)
  }

  const updateFormData = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const toggleArrayValue = (field: "curriculum" | "educationType", value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].includes(value) ? prev[field].filter((item) => item !== value) : [...prev[field], value],
    }))
  }

  const Confetti = () => (
    <div className="fixed inset-0 pointer-events-none z-50">
      {Array.from({ length: 50 }).map((_, i) => (
        <div
          key={i}
          className="absolute w-3 h-3 animate-confetti"
          style={{
            left: `${Math.random() * 100}%`,
            top: `-10%`,
            backgroundColor: ["#f59e0b", "#ea580c", "#dc2626", "#fbbf24"][Math.floor(Math.random() * 4)],
            animationDelay: `${Math.random() * 3}s`,
            animationDuration: `${3 + Math.random() * 2}s`,
          }}
        />
      ))}
    </div>
  )

  useEffect(() => {
    if (isSubmitted) {
      const redirectTimer = setTimeout(() => {
        window.location.href = "https://eotcssu.et"
      }, 10000) // 10 seconds

      return () => clearTimeout(redirectTimer)
    }
  }, [isSubmitted])

  if (isSubmitted) {
    return (
      <div
        className={`min-h-screen ${theme === "dark" ? "bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900" : "bg-gradient-to-br from-amber-50 via-orange-50 to-red-50"} flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-500`}
      >
        {showConfetti && <Confetti />}

        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            className={`absolute top-20 left-10 w-32 h-32 ${theme === "dark" ? "bg-amber-500/20" : "bg-amber-200/30"} rounded-full blur-3xl animate-pulse`}
          />
          <div
            className={`absolute bottom-20 right-10 w-40 h-40 ${theme === "dark" ? "bg-red-500/20" : "bg-red-200/30"} rounded-full blur-3xl animate-pulse delay-700`}
          />
          <div
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 ${theme === "dark" ? "bg-orange-500/10" : "bg-orange-200/20"} rounded-full blur-3xl animate-pulse delay-1000`}
          />

          {/* Floating particles */}
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className={`absolute w-2 h-2 ${theme === "dark" ? "bg-amber-400/30" : "bg-amber-400/20"} rounded-full animate-float`}
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 5}s`,
                animationDuration: `${10 + Math.random() * 10}s`,
              }}
            />
          ))}
        </div>

        <div className="text-center animate-in fade-in zoom-in duration-700 relative z-10 max-w-2xl mx-auto px-4">
          <div className="relative mb-6 sm:mb-8">
            <div className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 bg-gradient-to-br from-amber-400 via-orange-500 to-red-600 rounded-full flex items-center justify-center mx-auto shadow-2xl animate-in zoom-in duration-500 hover:scale-110 transition-transform">
              <CheckCircle2 className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 text-white animate-in zoom-in duration-700 delay-300" />
            </div>
            <div className="absolute inset-0 w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 mx-auto bg-gradient-to-br from-amber-400 to-red-600 rounded-full blur-xl opacity-50 animate-pulse" />
            <Sparkles className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 w-6 h-6 sm:w-8 sm:h-8 text-amber-500 animate-spin-slow" />
          </div>

          <h2
            className={`text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold ${theme === "dark" ? "bg-gradient-to-r from-amber-400 via-orange-400 to-red-500" : "bg-gradient-to-r from-amber-700 via-orange-600 to-red-700"} bg-clip-text text-transparent mb-6 sm:mb-8 animate-in slide-in-from-bottom duration-700 delay-200`}
          >
            እናመሰግናለን
          </h2>
          <div className="w-20 sm:w-24 md:w-32 h-1 bg-gradient-to-r from-amber-500 to-red-600 mx-auto rounded-full animate-in slide-in-from-bottom duration-700 delay-500" />
        </div>
      </div>
    )
  }

  return (
    <div
      className={`min-h-screen ${theme === "dark" ? "bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900" : "bg-gradient-to-br from-amber-50 via-orange-50 to-red-50"} py-6 sm:py-8 md:py-12 px-3 sm:px-4 relative overflow-hidden transition-colors duration-500`}
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-40">
        <div
          className={`absolute top-0 left-0 w-96 h-96 ${theme === "dark" ? "bg-amber-500/10" : "bg-amber-200/20"} rounded-full blur-3xl animate-pulse`}
        />
        <div
          className={`absolute bottom-0 right-0 w-96 h-96 ${theme === "dark" ? "bg-red-500/10" : "bg-red-200/20"} rounded-full blur-3xl animate-pulse delay-1000`}
        />
        <div
          className={`absolute top-1/2 left-1/4 w-64 h-64 ${theme === "dark" ? "bg-orange-500/10" : "bg-orange-200/20"} rounded-full blur-3xl animate-pulse delay-500`}
        />

        {/* Floating particles */}
        {Array.from({ length: 15 }).map((_, i) => (
          <div
            key={i}
            className={`absolute w-2 h-2 ${theme === "dark" ? "bg-amber-400/30" : "bg-amber-400/20"} rounded-full animate-float`}
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${10 + Math.random() * 10}s`,
            }}
          />
        ))}
      </div>

      <button
        onClick={toggleTheme}
        className={`fixed top-4 right-4 sm:top-6 sm:right-6 z-50 w-12 h-12 sm:w-14 sm:h-14 rounded-full ${theme === "dark" ? "bg-gray-800 hover:bg-gray-700" : "bg-white hover:bg-amber-50"} shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center group hover:scale-110 active:scale-95 border-2 ${theme === "dark" ? "border-amber-500/30" : "border-amber-200"}`}
        aria-label="Toggle theme"
      >
        {theme === "light" ? (
          <Moon className="w-5 h-5 sm:w-6 sm:h-6 text-gray-700 group-hover:text-amber-600 transition-colors" />
        ) : (
          <Sun className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 group-hover:text-amber-300 transition-colors" />
        )}
      </button>

      <div className="max-w-4xl mx-auto relative z-10" ref={formRef}>
        <div
          className={`text-center mb-6 sm:mb-8 md:mb-12 ${theme === "dark" ? "bg-gray-800/90" : "bg-white/90"} backdrop-blur-md rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 shadow-2xl ${theme === "dark" ? "border border-amber-500/20" : "border border-amber-200/50"} hover:shadow-3xl transition-shadow duration-500`}
        >
          <div className="flex justify-center mb-4 sm:mb-6">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 md:w-36 md:h-36 animate-in zoom-in duration-500 group">
              <div className="absolute inset-0 bg-gradient-to-br from-amber-400 to-red-600 rounded-full blur-xl opacity-30 animate-pulse group-hover:opacity-50 transition-opacity" />
              <Image
                src="/logo.png"
                alt="Ethiopian Orthodox Church Logo"
                fill
                className="object-contain drop-shadow-2xl relative z-10 group-hover:scale-105 transition-transform duration-300"
              />
            </div>
          </div>

          <div className="space-y-2 sm:space-y-3">
            <h1
              className={`text-sm sm:text-base md:text-xl lg:text-2xl xl:text-3xl font-bold ${theme === "dark" ? "text-gray-100" : "text-gray-800"} leading-relaxed animate-in slide-in-from-top duration-500 delay-100 px-2`}
            >
              በኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተ ክርስቲያን የአዲስ አበባ ሃገረስብከት ሰንበት ት/ቤቶች አንድነት
            </h1>
            <div className="w-20 sm:w-24 md:w-32 h-0.5 sm:h-1 bg-gradient-to-r from-amber-500 to-red-600 mx-auto rounded-full" />
            <h2
              className={`text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold ${theme === "dark" ? "bg-gradient-to-r from-amber-400 via-orange-400 to-red-500" : "bg-gradient-to-r from-amber-600 via-orange-600 to-red-700"} bg-clip-text text-transparent animate-in slide-in-from-top duration-500 delay-200 px-2`}
            >
              ቴክኖሎጂ ትስስር ማስተባበሪያ ክፍል
            </h2>
          </div>

          {lastSaved && (
            <div
              className={`mt-4 sm:mt-6 flex items-center justify-center gap-2 text-xs sm:text-sm ${theme === "dark" ? "text-gray-400" : "text-gray-600"} animate-in fade-in duration-300`}
            >
              <Save className="w-3 h-3 sm:w-4 sm:h-4 text-green-600" />
              <span className="text-center">መረጃ በራስ-ሰር ተቀምጧል - {lastSaved.toLocaleTimeString("am-ET")}</span>
            </div>
          )}
        </div>

        <div
          className={`${theme === "dark" ? "bg-gray-800/95" : "bg-white/95"} backdrop-blur-md rounded-2xl sm:rounded-3xl shadow-2xl p-4 sm:p-6 md:p-8 lg:p-10 ${theme === "dark" ? "border border-amber-500/20" : "border border-amber-200/50"} animate-in fade-in slide-in-from-bottom duration-700 hover:shadow-3xl transition-shadow duration-500`}
        >
          <div className="mb-6 sm:mb-8 md:mb-10">
            <div className="flex justify-between items-center mb-2 sm:mb-3">
              <span
                className={`text-xs sm:text-sm font-semibold ${theme === "dark" ? "text-gray-200 bg-gray-700" : "text-gray-700 bg-amber-50"} px-3 sm:px-4 py-1.5 sm:py-2 rounded-full ${theme === "dark" ? "border border-amber-500/30" : "border border-amber-200"} shadow-sm`}
              >
                ጥያቄ {currentStep + 1} ከ {totalSteps}
              </span>
              <span className="text-xs sm:text-sm font-semibold bg-gradient-to-r from-amber-600 to-red-600 bg-clip-text text-transparent">
                {Math.round(((currentStep + 1) / totalSteps) * 100)}%
              </span>
            </div>
            <div
              className={`w-full ${theme === "dark" ? "bg-gray-700" : "bg-gray-200"} rounded-full h-2 sm:h-3 shadow-inner overflow-hidden`}
            >
              <div
                className="bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 h-2 sm:h-3 rounded-full transition-all duration-700 ease-out shadow-lg relative overflow-hidden"
                style={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
              >
                <div className="absolute inset-0 bg-white/30 animate-shimmer" />
              </div>
            </div>
            <div className="flex justify-between mt-4 sm:mt-6 gap-1 sm:gap-2">
              {Array.from({ length: totalSteps }).map((_, index) => (
                <div
                  key={index}
                  className={`flex-1 max-w-[36px] sm:max-w-[44px] h-9 sm:h-11 rounded-lg sm:rounded-xl flex items-center justify-center text-xs sm:text-sm font-bold transition-all duration-500 ${
                    completedSteps.has(index) || index < currentStep
                      ? "bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-lg scale-105 ring-2 sm:ring-4 ring-green-200/50"
                      : index === currentStep
                        ? "bg-gradient-to-br from-amber-500 via-orange-500 to-red-600 text-white shadow-lg scale-110 ring-2 sm:ring-4 ring-amber-200/50 animate-pulse"
                        : index === currentStep + 1
                          ? `${theme === "dark" ? "bg-gray-700 text-amber-400" : "bg-amber-100 text-amber-600"} scale-105`
                          : `${theme === "dark" ? "bg-gray-700 text-gray-500" : "bg-gray-100 text-gray-400"}`
                  }`}
                >
                  {completedSteps.has(index) || index < currentStep ? (
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  ) : (
                    index + 1
                  )}
                </div>
              ))}
            </div>
          </div>

          {errors[currentStep] && (
            <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-red-50 border-2 border-red-200 rounded-xl flex items-start gap-2 sm:gap-3 animate-in slide-in-from-top duration-300">
              <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm sm:text-base text-red-700 font-medium">{errors[currentStep]}</p>
            </div>
          )}

          <div className="relative overflow-hidden min-h-[400px] sm:min-h-[450px]">
            {/* Step 1 */}
            <div
              className={`absolute w-full transition-all duration-700 ease-in-out ${
                currentStep === 0
                  ? "translate-x-0 opacity-100"
                  : currentStep > 0
                    ? "-translate-x-full opacity-0 pointer-events-none"
                    : "translate-x-full opacity-0 pointer-events-none"
              }`}
            >
              <div
                className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-right duration-500"
                style={{ animationDelay: "100ms" }}
              >
                <div className="flex items-center gap-2 sm:gap-3 mb-6 sm:mb-8">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-gradient-to-br from-amber-500 to-red-600 flex items-center justify-center text-white font-bold text-lg sm:text-xl shadow-lg hover:scale-110 transition-transform flex-shrink-0">
                    1
                  </div>
                  <h3
                    className={`text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold ${theme === "dark" ? "text-gray-100" : "text-gray-800"}`}
                  >
                    የሰንበት ት/ቤቱ ስም እና ደብር
                  </h3>
                </div>
                <div className="space-y-4 sm:space-y-6">
                  <div
                    className="group animate-in slide-in-from-bottom duration-500"
                    style={{ animationDelay: "200ms" }}
                  >
                    <Label
                      htmlFor="schoolName"
                      className={`text-base sm:text-lg font-semibold ${theme === "dark" ? "text-gray-200" : "text-gray-700"} mb-2 block`}
                    >
                      የሰንበት ት/ቤት ስም <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="schoolName"
                      value={formData.schoolName}
                      onChange={(e) => updateFormData("schoolName", e.target.value)}
                      className={`text-base sm:text-lg h-12 sm:h-14 border-2 ${theme === "dark" ? "bg-gray-700 border-gray-600 text-gray-100 focus:border-amber-500 hover:border-gray-500" : "bg-white border-gray-200 text-gray-900 focus:border-amber-500 hover:border-amber-300"} focus:ring-4 focus:ring-amber-200/50 transition-all duration-300 rounded-xl`}
                      placeholder="የሰንበት ት/ቤት ስም ያስገቡ"
                    />
                  </div>
                  <div
                    className="group animate-in slide-in-from-bottom duration-500"
                    style={{ animationDelay: "300ms" }}
                  >
                    <Label
                      htmlFor="parish"
                      className={`text-base sm:text-lg font-semibold ${theme === "dark" ? "text-gray-200" : "text-gray-700"} mb-2 block`}
                    >
                      ደብር <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="parish"
                      value={formData.parish}
                      onChange={(e) => updateFormData("parish", e.target.value)}
                      className={`text-base sm:text-lg h-12 sm:h-14 border-2 ${theme === "dark" ? "bg-gray-700 border-gray-600 text-gray-100 focus:border-amber-500 hover:border-gray-500" : "bg-white border-gray-200 text-gray-900 focus:border-amber-500 hover:border-amber-300"} focus:ring-4 focus:ring-amber-200/50 transition-all duration-300 rounded-xl`}
                      placeholder="ደብር ያስገቡ"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div
              className={`absolute w-full transition-all duration-700 ease-in-out ${
                currentStep === 1
                  ? "translate-x-0 opacity-100"
                  : currentStep > 1
                    ? "-translate-x-full opacity-0 pointer-events-none"
                    : "translate-x-full opacity-0 pointer-events-none"
              }`}
            >
              <div
                className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-right duration-500"
                style={{ animationDelay: "100ms" }}
              >
                <div className="flex items-center gap-2 sm:gap-3 mb-6 sm:mb-8">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-gradient-to-br from-amber-500 to-red-600 flex items-center justify-center text-white font-bold text-lg sm:text-xl shadow-lg hover:scale-110 transition-transform flex-shrink-0">
                    2
                  </div>
                  <h3
                    className={`text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold ${theme === "dark" ? "text-gray-100" : "text-gray-800"}`}
                  >
                    የሚከተሉት ስርዓተ ትምህርት
                  </h3>
                </div>
                <div className="space-y-3 sm:space-y-4">
                  <div
                    className={`flex items-center space-x-3 sm:space-x-4 p-4 sm:p-5 rounded-xl border-2 ${theme === "dark" ? "border-gray-600 hover:border-amber-500 hover:bg-gray-700/50" : "border-gray-200 hover:border-amber-400 hover:bg-amber-50/50"} transition-all duration-300 cursor-pointer group hover:scale-[1.02] hover:shadow-md animate-in slide-in-from-bottom duration-500`}
                    style={{ animationDelay: "200ms" }}
                  >
                    <Checkbox
                      id="curriculum1"
                      checked={formData.curriculum.includes("union")}
                      onCheckedChange={() => toggleArrayValue("curriculum", "union")}
                      className="w-5 h-5 sm:w-6 sm:h-6 border-2 data-[state=checked]:bg-gradient-to-br data-[state=checked]:from-amber-500 data-[state=checked]:to-red-600"
                    />
                    <Label
                      htmlFor="curriculum1"
                      className={`text-base sm:text-lg cursor-pointer flex-1 font-medium ${theme === "dark" ? "text-gray-200 group-hover:text-amber-400" : "text-gray-800 group-hover:text-amber-700"} transition-colors`}
                    >
                      በሰ/ት/ቤት አንድነት ካሪኩለም
                    </Label>
                  </div>
                  <div
                    className={`flex items-center space-x-3 sm:space-x-4 p-4 sm:p-5 rounded-xl border-2 ${theme === "dark" ? "border-gray-600 hover:border-amber-500 hover:bg-gray-700/50" : "border-gray-200 hover:border-amber-400 hover:bg-amber-50/50"} transition-all duration-300 cursor-pointer group hover:scale-[1.02] hover:shadow-md animate-in slide-in-from-bottom duration-500`}
                    style={{ animationDelay: "300ms" }}
                  >
                    <Checkbox
                      id="curriculum2"
                      checked={formData.curriculum.includes("own")}
                      onCheckedChange={() => toggleArrayValue("curriculum", "own")}
                      className="w-5 h-5 sm:w-6 sm:h-6 border-2 data-[state=checked]:bg-gradient-to-br data-[state=checked]:from-amber-500 data-[state=checked]:to-red-600"
                    />
                    <Label
                      htmlFor="curriculum2"
                      className={`text-base sm:text-lg cursor-pointer flex-1 font-medium ${theme === "dark" ? "text-gray-200 group-hover:text-amber-400" : "text-gray-800 group-hover:text-amber-700"} transition-colors`}
                    >
                      በራሳቸው በተቀረፁ ካሪኩለም
                    </Label>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div
              className={`absolute w-full transition-all duration-700 ease-in-out ${
                currentStep === 2
                  ? "translate-x-0 opacity-100"
                  : currentStep > 2
                    ? "-translate-x-full opacity-0 pointer-events-none"
                    : "translate-x-full opacity-0 pointer-events-none"
              }`}
            >
              <div
                className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-right duration-500"
                style={{ animationDelay: "100ms" }}
              >
                <div className="flex items-center gap-2 sm:gap-3 mb-6 sm:mb-8">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-gradient-to-br from-amber-500 to-red-600 flex items-center justify-center text-white font-bold text-lg sm:text-xl shadow-lg hover:scale-110 transition-transform flex-shrink-0">
                    3
                  </div>
                  <h3
                    className={`text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold ${theme === "dark" ? "text-gray-100" : "text-gray-800"}`}
                  >
                    ሰ/ት/ቤቱ ምን አይነት ትምህርቶችን ይሰጣል
                  </h3>
                </div>
                <div className="space-y-3 sm:space-y-4">
                  {[
                    { id: "edu1", value: "regular", label: "ቋሚ መደበኛ", delay: "200ms" },
                    { id: "edu2", value: "short", label: "አጫጭር ኮርስ", delay: "300ms" },
                    { id: "edu3", value: "distance", label: "የርቀት", delay: "400ms" },
                  ].map((item) => (
                    <div
                      key={item.id}
                      className={`flex items-center space-x-3 sm:space-x-4 p-4 sm:p-5 rounded-xl border-2 ${theme === "dark" ? "border-gray-600 hover:border-amber-500 hover:bg-gray-700/50" : "border-gray-200 hover:border-amber-400 hover:bg-amber-50/50"} transition-all duration-300 cursor-pointer group hover:scale-[1.02] hover:shadow-md animate-in slide-in-from-bottom duration-500`}
                      style={{ animationDelay: item.delay }}
                    >
                      <Checkbox
                        id={item.id}
                        checked={formData.educationType.includes(item.value)}
                        onCheckedChange={() => toggleArrayValue("educationType", item.value)}
                        className="w-5 h-5 sm:w-6 sm:h-6 border-2 data-[state=checked]:bg-gradient-to-br data-[state=checked]:from-amber-500 data-[state=checked]:to-red-600"
                      />
                      <Label
                        htmlFor={item.id}
                        className={`text-base sm:text-lg cursor-pointer flex-1 font-medium ${theme === "dark" ? "text-gray-200 group-hover:text-amber-400" : "text-gray-800 group-hover:text-amber-700"} transition-colors`}
                      >
                        {item.label}
                      </Label>
                    </div>
                  ))}
                  <div
                    className={`mt-4 sm:mt-6 p-4 sm:p-5 rounded-xl border-2 border-dashed ${theme === "dark" ? "border-gray-600 bg-gray-700/30 hover:bg-gray-700/50" : "border-gray-300 bg-gray-50/50 hover:bg-amber-50/30"} transition-colors animate-in slide-in-from-bottom duration-500`}
                    style={{ animationDelay: "500ms" }}
                  >
                    <Label
                      htmlFor="additionalEdu"
                      className={`text-base sm:text-lg font-semibold ${theme === "dark" ? "text-gray-200" : "text-gray-700"} mb-2 block`}
                    >
                      ተጨማሪ ካለ ቢገልፁልን
                    </Label>
                    <Input
                      id="additionalEdu"
                      value={formData.additionalEducation}
                      onChange={(e) => updateFormData("additionalEducation", e.target.value)}
                      className={`text-base sm:text-lg h-12 sm:h-14 border-2 ${theme === "dark" ? "bg-gray-700 border-gray-600 text-gray-100 focus:border-amber-500 hover:border-gray-500" : "bg-white border-gray-200 text-gray-900 focus:border-amber-500 hover:border-amber-300"} focus:ring-4 focus:ring-amber-200/50 transition-all duration-300 rounded-xl`}
                      placeholder="ተጨማሪ ትምህርት አይነት"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div
              className={`absolute w-full transition-all duration-700 ease-in-out ${
                currentStep === 3
                  ? "translate-x-0 opacity-100"
                  : currentStep > 3
                    ? "-translate-x-full opacity-0 pointer-events-none"
                    : "translate-x-full opacity-0 pointer-events-none"
              }`}
            >
              <div
                className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-right duration-500"
                style={{ animationDelay: "100ms" }}
              >
                <div className="flex items-center gap-2 sm:gap-3 mb-6 sm:mb-8">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-gradient-to-br from-amber-500 to-red-600 flex items-center justify-center text-white font-bold text-lg sm:text-xl shadow-lg hover:scale-110 transition-transform flex-shrink-0">
                    4
                  </div>
                  <h3
                    className={`text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold ${theme === "dark" ? "text-gray-100" : "text-gray-800"} leading-relaxed`}
                  >
                    ሰ/ት ቤቱ ቀደም ሲል የፊዚካል (face-to-face) ትምህርት ቤቱ ምን ያህል ጊዜ ቆይቷል?
                  </h3>
                </div>
                <Input
                  value={formData.faceToFaceDuration}
                  onChange={(e) => updateFormData("faceToFaceDuration", e.target.value)}
                  className={`text-base sm:text-lg h-12 sm:h-14 border-2 ${theme === "dark" ? "bg-gray-700 border-gray-600 text-gray-100 focus:border-amber-500 hover:border-gray-500" : "bg-white border-gray-200 text-gray-900 focus:border-amber-500 hover:border-amber-300"} focus:ring-4 focus:ring-amber-200/50 transition-all duration-300 rounded-xl animate-in slide-in-from-bottom duration-500`}
                  style={{ animationDelay: "200ms" }}
                  placeholder="ለምሳሌ: 5 ዓመት፣ 10 ዓመት"
                />
              </div>
            </div>

            {/* Steps 5-8 with similar enhancements */}
            {[
              { step: 4, title: "ሰንበት ት/ቤቱ ቴክኖሎጂ ትስስር ክፍል አቋቁሞል?", field: "hasTechDepartment" },
              { step: 5, title: "የኦንላይን ኮርስ ለማስጀመር ፍላጎት አለወይ?", field: "onlineInterest" },
              { step: 7, title: "ኦንላይን ኮርስ ለማስጀመር በቂ የተደራጀ ክፋል አለወይ?", field: "hasOrganizedDepartment" },
            ].map(({ step, title, field }) => (
              <div
                key={step}
                className={`absolute w-full transition-all duration-700 ease-in-out ${
                  currentStep === step
                    ? "translate-x-0 opacity-100"
                    : currentStep > step
                      ? "-translate-x-full opacity-0 pointer-events-none"
                      : "translate-x-full opacity-0 pointer-events-none"
                }`}
              >
                <div
                  className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-right duration-500"
                  style={{ animationDelay: "100ms" }}
                >
                  <div className="flex items-center gap-2 sm:gap-3 mb-6 sm:mb-8">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-gradient-to-br from-amber-500 to-red-600 flex items-center justify-center text-white font-bold text-lg sm:text-xl shadow-lg hover:scale-110 transition-transform flex-shrink-0">
                      {step + 1}
                    </div>
                    <h3
                      className={`text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold ${theme === "dark" ? "text-gray-100" : "text-gray-800"}`}
                    >
                      {title}
                    </h3>
                  </div>
                  <RadioGroup
                    value={formData[field as keyof typeof formData] as string}
                    onValueChange={(value) => updateFormData(field, value)}
                    className="space-y-3 sm:space-y-4"
                  >
                    {["yes", "no"].map((value, idx) => (
                      <div
                        key={value}
                        className={`flex items-center space-x-3 sm:space-x-4 p-4 sm:p-5 rounded-xl border-2 ${theme === "dark" ? "border-gray-600 hover:border-amber-500 hover:bg-gray-700/50" : "border-gray-200 hover:border-amber-400 hover:bg-amber-50/50"} transition-all duration-300 cursor-pointer group hover:scale-[1.02] hover:shadow-md animate-in slide-in-from-bottom duration-500`}
                        style={{ animationDelay: `${200 + idx * 100}ms` }}
                      >
                        <RadioGroupItem
                          value={value}
                          id={`${field}-${value}`}
                          className="w-5 h-5 sm:w-6 sm:h-6 border-2"
                        />
                        <Label
                          htmlFor={`${field}-${value}`}
                          className={`text-base sm:text-lg cursor-pointer flex-1 font-medium ${theme === "dark" ? "text-gray-200 group-hover:text-amber-400" : "text-gray-800 group-hover:text-amber-700"} transition-colors`}
                        >
                          {value === "yes" ? "አዎ" : "አይደለም"}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>
              </div>
            ))}

            {/* Step 7 - Knowledge level */}
            <div
              className={`absolute w-full transition-all duration-700 ease-in-out ${
                currentStep === 6
                  ? "translate-x-0 opacity-100"
                  : currentStep > 6
                    ? "-translate-x-full opacity-0 pointer-events-none"
                    : "translate-x-full opacity-0 pointer-events-none"
              }`}
            >
              <div
                className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-right duration-500"
                style={{ animationDelay: "100ms" }}
              >
                <div className="flex items-center gap-2 sm:gap-3 mb-6 sm:mb-8">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-gradient-to-br from-amber-500 to-red-600 flex items-center justify-center text-white font-bold text-lg sm:text-xl shadow-lg hover:scale-110 transition-transform flex-shrink-0">
                    7
                  </div>
                  <h3
                    className={`text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold ${theme === "dark" ? "text-gray-100" : "text-gray-800"}`}
                  >
                    ስለ ኦንላይን ኮርስ ምን ያህል ያቃሉ?
                  </h3>
                </div>
                <RadioGroup
                  value={formData.onlineKnowledge}
                  onValueChange={(value) => updateFormData("onlineKnowledge", value)}
                  className="space-y-3 sm:space-y-4"
                >
                  {[
                    { value: "none", label: "በጣም ትንሽ" },
                    { value: "little", label: "ትንሽ" },
                    { value: "moderate", label: "መካከለኛ" },
                    { value: "good", label: "ጥሩ" },
                    { value: "expert", label: "በጣም ጥሩ" },
                  ].map((option, idx) => (
                    <div
                      key={option.value}
                      className={`flex items-center space-x-3 sm:space-x-4 p-4 sm:p-5 rounded-xl border-2 ${theme === "dark" ? "border-gray-600 hover:border-amber-500 hover:bg-gray-700/50" : "border-gray-200 hover:border-amber-400 hover:bg-amber-50/50"} transition-all duration-300 cursor-pointer group hover:scale-[1.02] hover:shadow-md animate-in slide-in-from-bottom duration-500`}
                      style={{ animationDelay: `${200 + idx * 100}ms` }}
                    >
                      <RadioGroupItem
                        value={option.value}
                        id={`know-${option.value}`}
                        className="w-5 h-5 sm:w-6 sm:h-6 border-2"
                      />
                      <Label
                        htmlFor={`know-${option.value}`}
                        className={`text-base sm:text-lg cursor-pointer flex-1 font-medium ${theme === "dark" ? "text-gray-200 group-hover:text-amber-400" : "text-gray-800 group-hover:text-amber-700"} transition-colors`}
                      >
                        {option.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            </div>

            {/* Step 9 */}
            <div
              className={`absolute w-full transition-all duration-700 ease-in-out ${
                currentStep === 8
                  ? "translate-x-0 opacity-100"
                  : currentStep > 8
                    ? "-translate-x-full opacity-0 pointer-events-none"
                    : "translate-x-full opacity-0 pointer-events-none"
              }`}
            >
              <div
                className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-right duration-500"
                style={{ animationDelay: "100ms" }}
              >
                <div className="flex items-center gap-2 sm:gap-3 mb-6 sm:mb-8">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-gradient-to-br from-amber-500 to-red-600 flex items-center justify-center text-white font-bold text-lg sm:text-xl shadow-lg hover:scale-110 transition-transform flex-shrink-0">
                    9
                  </div>
                  <h3
                    className={`text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold ${theme === "dark" ? "text-gray-100" : "text-gray-800"} leading-relaxed`}
                  >
                    ለራቁ አባላት ትምህርቶችን ለማዳረስ ምን አይነት መንገድ ትጠቀማላችሁ?
                  </h3>
                </div>
                <Textarea
                  value={formData.deliveryMethod}
                  onChange={(e) => updateFormData("deliveryMethod", e.target.value)}
                  className={`min-h-[180px] sm:min-h-[220px] text-base sm:text-lg border-2 ${theme === "dark" ? "bg-gray-700 border-gray-600 text-gray-100 focus:border-amber-500 hover:border-gray-500" : "bg-white border-gray-200 text-gray-900 focus:border-amber-500 hover:border-amber-300"} focus:ring-4 focus:ring-amber-200/50 transition-all duration-300 rounded-xl resize-none animate-in slide-in-from-bottom duration-500`}
                  style={{ animationDelay: "200ms" }}
                  placeholder="እባክዎ ዝርዝር ያብራሩ..."
                />
              </div>
            </div>
          </div>

          <div
            className={`flex flex-col sm:flex-row justify-between items-stretch sm:items-center mt-6 sm:mt-8 md:mt-10 pt-6 sm:pt-8 border-t-2 ${theme === "dark" ? "border-gray-700" : "border-gray-200"} gap-3 sm:gap-4`}
          >
            <div className="flex flex-col items-start gap-1 order-2 sm:order-1">
              <Button
                onClick={handlePrevious}
                disabled={currentStep === 0}
                variant="outline"
                size="lg"
                className={`w-full sm:w-auto text-base sm:text-lg h-12 sm:h-14 px-6 sm:px-8 rounded-xl border-2 ${theme === "dark" ? "bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600 hover:border-amber-500" : "bg-transparent border-gray-300 hover:bg-amber-50 hover:border-amber-400"} disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-semibold hover:scale-105 active:scale-95`}
              >
                <ChevronLeft className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                ወደ ኋላ
              </Button>
              {currentStep > 0 && (
                <span
                  className={`text-xs ${theme === "dark" ? "text-gray-500" : "text-gray-500"} ml-2 hidden sm:inline`}
                >
                  Shift + Enter
                </span>
              )}
            </div>

            <div className="flex flex-col items-end gap-1 order-1 sm:order-2">
              {currentStep === totalSteps - 1 ? (
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  size="lg"
                  className="w-full sm:w-auto bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 hover:from-amber-600 hover:via-orange-600 hover:to-red-700 text-base sm:text-lg h-12 sm:h-14 px-6 sm:px-8 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 font-semibold hover:scale-105 active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      በመላክ ላይ...
                    </>
                  ) : (
                    <>
                      ላክ
                      <Send className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
                    </>
                  )}
                </Button>
              ) : (
                <Button
                  onClick={handleNext}
                  size="lg"
                  className="w-full sm:w-auto bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 hover:from-amber-600 hover:via-orange-600 hover:to-red-700 text-base sm:text-lg h-12 sm:h-14 px-6 sm:px-8 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 font-semibold hover:scale-105 active:scale-95"
                >
                  ቀጣይ
                  <ChevronRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
                </Button>
              )}
              {currentStep < totalSteps - 1 && (
                <span
                  className={`text-xs ${theme === "dark" ? "text-gray-500" : "text-gray-500"} mr-2 hidden sm:inline`}
                >
                  Enter
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
