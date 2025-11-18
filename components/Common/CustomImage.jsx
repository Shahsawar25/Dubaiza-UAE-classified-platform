// components/Common/CustomImage.jsx (or wherever you put it)
"use client";

import { getPlaceholderImage } from "@/redux/reducer/settingSlice";
import Image from "next/image";
import { useEffect, useState } from "react"; // Import useEffect
import { useSelector } from "react-redux";

const CustomImage = ({ src, alt, ...props }) => {
  const placeholderImage = useSelector(getPlaceholderImage);
  const fallback = "/assets/Transperant_Placeholder.png"; // Make sure this path is correct and accessible in your public folder!

  // Helper to determine the effective initial source
  const getEffectiveSrc = (currentSrc) => {
    const trimmedSrc = currentSrc && typeof currentSrc === "string" ? currentSrc.trim() : currentSrc;
    const trimmedPlaceholder = placeholderImage && typeof placeholderImage === "string" ? placeholderImage.trim() : placeholderImage;

    return (trimmedSrc || trimmedPlaceholder || fallback);
  };

  const [imgSrc, setImgSrc] = useState(() => getEffectiveSrc(src)); // Initialize with effective src

  // Use useEffect to update imgSrc when the 'src' prop changes
  useEffect(() => {
    // Only update if the new src is different from the current imgSrc,
    // or if the src prop becomes null/undefined and we need to fall back.
    const newEffectiveSrc = getEffectiveSrc(src);
    if (imgSrc !== newEffectiveSrc) {
      setImgSrc(newEffectiveSrc);
    }
    // Also, reset imgSrc to initial if src prop changes
    // This handles cases where a previous error caused it to switch to fallback,
    // but a new valid src is now provided.
    // If src is valid and not already the fallback, try to set it.
    if (src && src !== imgSrc && src !== placeholderImage && src !== fallback) {
        setImgSrc(src);
    }
  }, [src, placeholderImage, fallback, imgSrc]); // Depend on src, placeholderImage, fallback, and imgSrc (for the reset logic)

  const handleError = () => {
    // Only set fallback if the current imgSrc is not already a fallback
    if (imgSrc !== placeholderImage && typeof placeholderImage === "string" && placeholderImage.trim()) {
      setImgSrc(placeholderImage);
    } else if (imgSrc !== fallback) {
      setImgSrc(fallback);
    }
  };

  return (
    <Image
      src={imgSrc}
      alt={alt}
      onError={handleError}
      loading="lazy"
      {...props} // width, height, className etc can still be passed
    />
  );
};

export default CustomImage;