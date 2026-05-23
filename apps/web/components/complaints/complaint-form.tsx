"use client";

import { useCallback, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Crosshair, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { createComplaint } from "@/services/complaints";
import { uploadImages } from "@/services/api";
import type { Category } from "@/types/domain";

const categories: Category[] = ["POTHOLE", "GARBAGE", "WATER_LEAKAGE", "BROKEN_STREETLIGHT", "DRAINAGE", "OTHER"];

export function ComplaintForm() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "POTHOLE" as Category,
    latitude: "",
    longitude: "",
    address: "",
    ward: ""
  });
  const [files, setFiles] = useState<File[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: async () => {
      const uploaded = files.length ? await uploadImages(files) : { images: [] };
      return createComplaint({
        ...form,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        imageIds: uploaded.images.map(image => image.id)
      });
    },
    onSuccess: data => {
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
      setMessage(`Complaint ${data.complaint.referenceCode} submitted for review.`);
      setForm({ title: "", description: "", category: "POTHOLE", latitude: "", longitude: "", address: "", ward: "" });
      setFiles([]);
    }
  });

  const captureLocation = useCallback(() => {
    navigator.geolocation.getCurrentPosition(position => {
      setForm(current => ({
        ...current,
        latitude: position.coords.latitude.toFixed(7),
        longitude: position.coords.longitude.toFixed(7)
      }));
    });
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit civic complaint</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-5"
          onSubmit={event => {
            event.preventDefault();
            mutation.mutate();
          }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Title">
              <Input value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} required minLength={5} />
            </Field>
            <Field label="Category">
              <Select value={form.category} onChange={event => setForm({ ...form, category: event.target.value as Category })}>
                {categories.map(category => (
                  <option key={category} value={category}>
                    {category.replaceAll("_", " ")}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Description">
            <Textarea value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} required minLength={20} />
          </Field>
          <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto]">
            <Field label="Latitude">
              <Input value={form.latitude} onChange={event => setForm({ ...form, latitude: event.target.value })} required />
            </Field>
            <Field label="Longitude">
              <Input value={form.longitude} onChange={event => setForm({ ...form, longitude: event.target.value })} required />
            </Field>
            <div className="flex items-end">
              <Button type="button" variant="secondary" onClick={captureLocation}>
                <Crosshair className="h-4 w-4" />
                Capture GPS
              </Button>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Address">
              <Input value={form.address} onChange={event => setForm({ ...form, address: event.target.value })} />
            </Field>
            <Field label="Ward">
              <Input value={form.ward} onChange={event => setForm({ ...form, ward: event.target.value })} />
            </Field>
          </div>
          <label className="grid min-h-36 cursor-pointer place-items-center rounded-lg border border-dashed border-border bg-muted/40 px-4 py-8 text-center transition hover:bg-muted">
            <UploadCloud className="mb-2 h-6 w-6 text-primary" />
            <span className="text-sm font-medium">Drop or choose up to 6 images</span>
            <span className="mt-1 text-xs text-muted-foreground">JPEG, PNG, or WebP, 8 MB each</span>
            <input
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={event => setFiles(Array.from(event.target.files ?? []).slice(0, 6))}
            />
          </label>
          {files.length ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {files.map(file => (
                <div key={`${file.name}-${file.size}`} className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs">
                  <Camera className="h-4 w-4 text-primary" />
                  <span className="truncate">{file.name}</span>
                </div>
              ))}
            </div>
          ) : null}
          {mutation.error ? <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{mutation.error.message}</p> : null}
          {message ? <p className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary">{message}</p> : null}
          <Button disabled={mutation.isPending}>{mutation.isPending ? "Submitting..." : "Submit complaint"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}
