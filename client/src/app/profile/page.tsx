"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import Link from "next/link";
import { UserRound } from "lucide-react";
import { useEffect, useState, type ChangeEvent } from "react";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import { z } from "zod";
import { ApiError, apiRequest } from "@/lib/api";
import { shippingFormSchema } from "@/types";

const profileSchema = shippingFormSchema
  .extend({
    name: z.string().trim().min(1, "Name is required.").max(100),
    email: z.email().max(191).transform((value) => value.trim().toLowerCase()),
    address: z.string().trim().min(1, "Address is required.").max(200),
    city: z.string().trim().min(1, "City is required.").max(100),
    currentPassword: z.string().optional(),
    newPassword: z.string().optional(),
  })
  .superRefine((profile, context) => {
    if (profile.currentPassword || profile.newPassword) {
      if (!profile.currentPassword) {
        context.addIssue({
          code: "custom",
          path: ["currentPassword"],
          message: "Enter your current password.",
        });
      }
      if (!profile.newPassword) {
        context.addIssue({
          code: "custom",
          path: ["newPassword"],
          message: "Enter a new password.",
        });
      } else if (profile.newPassword.length < 8) {
        context.addIssue({
          code: "custom",
          path: ["newPassword"],
          message: "Password must be at least 8 characters.",
        });
      } else if (profile.newPassword.length > 128) {
        context.addIssue({
          code: "custom",
          path: ["newPassword"],
          message: "Password must be no more than 128 characters.",
        });
      }
    }
  });

type ProfileFormInputs = z.infer<typeof profileSchema>;
type ProfileUser = {
  email: string;
  role: "customer" | "admin";
  fullName: string;
  phone: string;
  address: string;
  city: string;
  avatar: string;
};
type ProfileResponse = { user: ProfileUser };

const ProfilePage = () => {
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarData, setAvatarData] = useState<string>();
  const [avatarError, setAvatarError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [saved, setSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormInputs>({
    resolver: zodResolver(profileSchema),
  });

  useEffect(() => {
    apiRequest<ProfileResponse>("/auth/me")
      .then(({ user: currentUser }) => {
        setUser(currentUser);
        setAvatarPreview(currentUser.avatar);
        reset({
          name: currentUser.fullName,
          email: currentUser.email,
          phone: currentUser.phone,
          address: currentUser.address,
          city: currentUser.city,
          currentPassword: "",
          newPassword: "",
        });
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          window.location.replace("/login?mode=login");
          return;
        }
        setRequestError(
          error instanceof Error
            ? error.message
            : "Could not load your profile."
        );
      })
      .finally(() => setIsLoading(false));
  }, [reset]);

  const chooseAvatar = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarError("");
    setSaved(false);

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setAvatarError("Choose a PNG, JPEG, or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > 1_000_000) {
      setAvatarError("Profile pictures must be 1 MB or smaller.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setAvatarError("Could not read the selected image.");
        return;
      }
      setAvatarData(reader.result);
      setAvatarPreview(reader.result);
    };
    reader.onerror = () => setAvatarError("Could not read the selected image.");
    reader.readAsDataURL(file);
  };

  const saveProfile = async (data: ProfileFormInputs) => {
    setRequestError("");
    setAvatarError("");
    setSaved(false);
    try {
      const updated = await apiRequest<ProfileResponse>("/profile", {
        method: "PATCH",
        body: JSON.stringify({
          fullName: data.name,
          email: data.email,
          phone: data.phone,
          address: data.address,
          city: data.city,
          ...(data.currentPassword && data.newPassword
            ? {
                currentPassword: data.currentPassword,
                newPassword: data.newPassword,
              }
            : {}),
          ...(avatarData ? { avatar: avatarData } : {}),
        }),
      });
      setUser(updated.user);
      setAvatarPreview(updated.user.avatar);
      setAvatarData(undefined);
      reset({
        name: updated.user.fullName,
        email: updated.user.email,
        phone: updated.user.phone,
        address: updated.user.address,
        city: updated.user.city,
        currentPassword: "",
        newPassword: "",
      });
      window.dispatchEvent(new Event("profile-updated"));
      setSaved(true);
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : "Could not save your profile."
      );
    }
  };

  if (isLoading) {
    return <p className="py-12 text-center text-sm text-gray-500">Loading profile...</p>;
  }
  if (!user) {
    return (
      <section
        role="alert"
        className="mx-auto mt-10 max-w-xl rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700"
      >
        <p>{requestError || "Sign in to edit your profile."}</p>
        <Link href="/login?mode=login" className="mt-3 inline-block underline">
          Go to sign in
        </Link>
      </section>
    );
  }

  return (
    <main className="mx-auto mt-10 max-w-2xl">
      {user.role === "admin" && (
        <div className="mb-6 flex justify-end">
          <a
            href="/admin"
            className="text-sm font-medium text-gray-700 underline hover:text-black"
          >
            Admin portal
          </a>
        </div>
      )}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-lg sm:p-8">
        <h1 className="text-2xl font-semibold text-gray-900">Edit profile</h1>
        <p className="mt-2 text-sm text-gray-500">
          Update your account details and default shipping address.
        </p>

        {avatarPreview && (
          <div className="mt-6 flex items-center gap-4">
            {avatarPreview === "/users/1.png" ? (
              <div className="flex h-20 w-20 items-center justify-center rounded-full border border-gray-200 bg-gray-50 text-gray-500">
                <UserRound aria-hidden="true" />
              </div>
            ) : (
              <Image
                src={avatarPreview}
                alt="Profile picture"
                width={80}
                height={80}
                unoptimized
                className="h-20 w-20 rounded-full border border-gray-200 object-cover"
              />
            )}
            <div>
              <label
                htmlFor="avatar"
                className="cursor-pointer text-sm font-medium text-gray-800 underline"
              >
                Change profile picture
              </label>
              <input
                id="avatar"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={chooseAvatar}
                className="sr-only"
              />
              <p className="mt-1 text-xs text-gray-500">
                PNG, JPEG, or WebP; up to 1 MB.
              </p>
            </div>
          </div>
        )}

        <form
          className="mt-8 flex flex-col gap-5"
          onSubmit={handleSubmit(saveProfile)}
          noValidate
        >
          <ProfileField
            id="name"
            label="Name"
            type="text"
            autoComplete="name"
            register={register("name")}
            error={errors.name?.message}
          />
          <ProfileField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            register={register("email")}
            error={errors.email?.message}
          />
          <ProfileField
            id="phone"
            label="Phone"
            type="tel"
            autoComplete="tel"
            register={register("phone")}
            error={errors.phone?.message}
          />
          <ProfileField
            id="address"
            label="Address"
            type="text"
            autoComplete="street-address"
            register={register("address")}
            error={errors.address?.message}
          />
          <ProfileField
            id="city"
            label="City"
            type="text"
            autoComplete="address-level2"
            register={register("city")}
            error={errors.city?.message}
          />

          <div className="border-t border-gray-200 pt-5">
            <h2 className="font-medium text-gray-900">Change password</h2>
            <p className="mt-1 text-xs text-gray-500">
              Leave both password fields empty to keep your current password.
            </p>
          </div>
          <ProfileField
            id="currentPassword"
            label="Current password"
            type="password"
            autoComplete="current-password"
            register={register("currentPassword")}
            error={errors.currentPassword?.message}
          />
          <ProfileField
            id="newPassword"
            label="New password"
            type="password"
            autoComplete="new-password"
            register={register("newPassword")}
            error={errors.newPassword?.message}
          />

          {(avatarError || requestError) && (
            <p role="alert" className="text-sm text-red-600">
              {avatarError || requestError}
            </p>
          )}
          {saved && (
            <p role="status" className="text-sm text-green-700">
              Profile updated.
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-gray-800 px-5 py-3 text-sm font-medium text-white hover:bg-gray-900 disabled:opacity-50"
          >
            {isSubmitting ? "Saving..." : "Save profile"}
          </button>
        </form>
      </section>
      <div className="mt-5 text-center text-sm">
        <Link href="/" className="text-gray-600 underline hover:text-black">
          Back to storefront
        </Link>
      </div>
    </main>
  );
};

type ProfileFieldProps = {
  id: string;
  label: string;
  type: string;
  autoComplete: string;
  register: UseFormRegisterReturn;
  error?: string;
};

const ProfileField = ({
  id,
  label,
  type,
  autoComplete,
  register,
  error,
}: ProfileFieldProps) => (
  <div className="flex flex-col gap-2">
    <label htmlFor={id} className="text-sm font-medium text-gray-700">
      {label}
    </label>
    <input
      id={id}
      type={type}
      autoComplete={autoComplete}
      className="h-11 rounded-lg border border-gray-300 px-3 text-sm outline-none focus:border-gray-800 focus:ring-2 focus:ring-gray-200"
      {...register}
    />
    {error && <p className="text-xs text-red-500">{error}</p>}
  </div>
);

export default ProfilePage;
