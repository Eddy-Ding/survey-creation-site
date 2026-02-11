'use client'

import React, { useRef, useState } from 'react'

interface SimpleAddressAutocompleteProps {
    value: string
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
    name: string
    id: string
    required?: boolean
    placeholder?: string
    className?: string
}

const mockAddresses = [
    "123 Main Street, New York, NY 10001",
    "456 Oak Avenue, Los Angeles, CA 90210",
    "789 Pine Road, Chicago, IL 60601",
    "321 Elm Street, Houston, TX 77001",
    "654 Maple Drive, Phoenix, AZ 85001",
    "987 Cedar Lane, Philadelphia, PA 19101",
    "147 Birch Boulevard, San Antonio, TX 78201",
    "258 Spruce Street, San Diego, CA 92101",
    "369 Willow Way, Dallas, TX 75201",
    "741 Ash Avenue, San Jose, CA 95101",
    "12 Broadway, New York, NY 10004",
    "34 Market Street, San Francisco, CA 94102",
    "56 State Street, Boston, MA 02109",
    "78 First Avenue, Seattle, WA 98101",
    "90 Second Street, Portland, OR 97201",
    "11 Third Street, Austin, TX 78701",
    "22 Fourth Avenue, Denver, CO 80202",
    "33 Fifth Street, Miami, FL 33101",
    "44 Sixth Avenue, Atlanta, GA 30309",
    "55 Seventh Street, Nashville, TN 37201"
]

export default function SimpleAddressAutocomplete({
    value,
    onChange,
    name,
    id,
    required = false,
    placeholder = "Enter your address",
    className = ""
}: SimpleAddressAutocompleteProps) {
    const [suggestions, setSuggestions] = useState<string[]>([])
    const [showSuggestions, setShowSuggestions] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const inputValue = e.target.value
        onChange(e) // Call the parent's onChange

        console.log('Address input changed:', inputValue) // Debug log

        if (inputValue.length >= 1) {
            const filtered = mockAddresses
                .filter(address =>
                    address.toLowerCase().includes(inputValue.toLowerCase())
                )
                .slice(0, 5)
            console.log('Filtered suggestions:', filtered) // Debug log
            setSuggestions(filtered)
            setShowSuggestions(filtered.length > 0)
        } else {
            setSuggestions([])
            setShowSuggestions(false)
        }
    }

    const handleSuggestionClick = (suggestion: string) => {
        // Create a synthetic event to maintain compatibility
        const syntheticEvent = {
            target: {
                name,
                value: suggestion
            }
        } as React.ChangeEvent<HTMLInputElement>

        onChange(syntheticEvent)
        setSuggestions([])
        setShowSuggestions(false)
    }

    const handleBlur = () => {
        // Delay hiding to allow for clicks
        setTimeout(() => {
            setShowSuggestions(false)
        }, 200)
    }

    return (
        <div className="relative">
            <input
                ref={inputRef}
                id={id}
                name={name}
                type="text"
                required={required}
                value={value}
                onChange={handleInputChange}
                onBlur={handleBlur}
                onFocus={() => {
                    if (suggestions.length > 0) {
                        setShowSuggestions(true)
                    }
                }}
                className={className}
                placeholder={placeholder}
                autoComplete="street-address"
            />

            {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-xl max-h-60 overflow-auto">
                    {suggestions.map((suggestion, index) => (
                        <button
                            key={index}
                            type="button"
                            className="w-full px-4 py-2 text-left hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-none border-b border-gray-100 last:border-b-0 transition-colors duration-150"
                            onMouseDown={(e) => e.preventDefault()} // Prevent blur
                            onClick={() => handleSuggestionClick(suggestion)}
                        >
                            <div className="flex items-center">
                                <svg className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span className="text-sm text-gray-900 truncate">{suggestion}</span>
                            </div>
                        </button>
                    ))}
                </div>
            )}

            {showSuggestions && suggestions.length === 0 && value.length >= 2 && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-xl">
                    <div className="px-4 py-2 text-sm text-gray-500">
                        No addresses found. Please type your full address.
                    </div>
                </div>
            )}
        </div>
    )
}
