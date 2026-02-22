"use client";

import {
  Dialog,
  Transition,
  TransitionChild,
  DialogPanel,
  DialogTitle,
} from "@headlessui/react";
import toast from "react-hot-toast";
import { Fragment, useState } from "react";
import Button from "../shared/Button";
import useAuth from "@/hooks/useAuth";
import axios from "axios";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { imageUpload } from "@/lib/imageUpload";
import { FiUpload, FiX, FiCheckCircle, FiInfo } from "react-icons/fi";

const PurchaseModal = ({ closeModal, isOpen, cake, refetch }: any) => {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { sessionUser } = useAuth();
  const { category, price, name, seller, quantity, _id, discount } = cake;
  const [totalQuantity, setTotalQuantity] = useState(1);
  const actualPrice = discount?.isDiscounted ? discount?.discountPrice : price;
  const [totalPrice, setTotalPrice] = useState(actualPrice);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [purchaseInfo, setPurchaseInfo] = useState({
    customer: {
      name: sessionUser?.name,
      email: sessionUser?.email,
      image: sessionUser?.image,
    },
    cakeId: _id,
    price: totalPrice,
    quantity: totalQuantity,
    seller: seller?.email,
    address: "",
    phone: "",
    status: "Pending",
    createdAt: new Date().toISOString(),
    paymentProof: "",
  });

  function handleQuantity(value: number) {
    if (value > quantity) {
      setTotalQuantity(quantity);
      return toast.error("Quantity exceeds available stock");
    }
    if (value < 1) {
      setTotalQuantity(1);
      return toast.error("Quantity can't be less than 1");
    }
    setTotalQuantity(value);
    const newTotalPrice = value * actualPrice;
    setTotalPrice(newTotalPrice);
    setPurchaseInfo((prev) => ({
      ...prev,
      quantity: value,
      price: newTotalPrice,
    }));
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageFile(file);
    const imageURL = URL.createObjectURL(file);
    setImagePreview(imageURL);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  async function handlePurchase() {
    if (!imageFile) return toast.error("Please upload a payment proof");

    try {
      setLoading(true);

      const imageURL = await imageUpload(imageFile);
      if (!imageURL) {
        toast.error("Image upload failed");
        return;
      }

      const orderData = { ...purchaseInfo, paymentProof: imageURL };

      await axios.post("/api/order", orderData);
      await axios.patch(`/api/dashboard/update-cake-quentity/${_id}`, {
        quantityToUpdate: totalQuantity,
        status: "decrease",
      });

      refetch();
      toast.success("Order placed successfully!");
      router.push(
        `${process.env.NEXT_PUBLIC_DOMAIN}/dashboard/customer/my-orders`
      );
    } catch (error) {
      console.error(error);
      toast.error("Purchase failed. Please try again.");
    } finally {
      closeModal();
      setLoading(false);
    }
  }

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={closeModal}>
        <TransitionChild
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/30"/>
        </TransitionChild>

        <div className="fixed inset-0 flex items-center justify-center p-4">
          <TransitionChild
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0 scale-95"
            enterTo="opacity-100 scale-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100 scale-100"
            leaveTo="opacity-0 scale-95"
          >
            <DialogPanel className="w-full max-w-lg bg-white rounded-xl shadow-xl transform transition-all">
              <div className="p-6">
                <DialogTitle
                  as="h3"
                  className="text-2xl font-bold text-center text-gray-900"
                >
                  Complete Your Order
                </DialogTitle>

                <div className="mt-6 space-y-6 max-h-[65vh] overflow-y-auto pr-2">
                  {/* Order Summary */}
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-medium text-gray-900 mb-3">
                      Order Summary
                    </h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Product:</span>
                        <span className="font-medium">{name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Category:</span>
                        <span className="capitalize">{category}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Price:</span>
                        <div>
                          {discount?.isDiscounted ? (
                            <div className="flex items-center">
                              <span className="line-through text-gray-400 mr-2">
                                ৳{price}
                              </span>
                              <span className="font-bold text-pink-500">
                                ৳{actualPrice}
                              </span>
                            </div>
                          ) : (
                            <span>৳{price}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Available:</span>
                        <span>{quantity} units</span>
                      </div>
                    </div>
                  </div>

                  {/* Quantity Selector */}
                  <div>
                    <label
                      htmlFor="quantity"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Quantity
                    </label>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleQuantity(totalQuantity - 1)}
                        disabled={totalQuantity <= 1}
                        className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-300 disabled:opacity-50"
                      >
                        -
                      </button>
                      <input
                        value={totalQuantity}
                        onChange={(e) =>
                          handleQuantity(parseInt(e.target.value) || 0)
                        }
                        className="w-20 px-3 py-2 border rounded-lg border-gray-300 text-center outline-none bg-white"
                        name="quantity"
                        id="quantity"
                        type="number"
                        min="1"
                        max={quantity}
                      />
                      <button
                        onClick={() => handleQuantity(totalQuantity + 1)}
                        disabled={totalQuantity >= quantity}
                        className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-300 disabled:opacity-50"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Shipping Information */}
                  <div className="space-y-4">
                    <h4 className="font-medium text-gray-900">
                      Shipping Information
                    </h4>
                    <div>
                      <label
                        htmlFor="address"
                        className="block text-sm font-medium text-gray-700 mb-1"
                      >
                        Delivery Address
                      </label>
                      <input
                        onChange={(e) =>
                          setPurchaseInfo((prev) => ({
                            ...prev,
                            address: e.target.value,
                          }))
                        }
                        value={purchaseInfo.address}
                        className="w-full px-4 py-2 border rounded-lg border-gray-300 outline-none bg-white"
                        placeholder="Your full address"
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="phone"
                        className="block text-sm font-medium text-gray-700 mb-1"
                      >
                        Phone Number
                      </label>
                      <input
                        onChange={(e) =>
                          setPurchaseInfo((prev) => ({
                            ...prev,
                            phone: e.target.value,
                          }))
                        }
                        value={purchaseInfo.phone}
                        className="w-full px-4 py-2 border rounded-lg border-gray-300 bg-white outline-none"
                        placeholder="01XXXXXXXXX"
                        required
                        type="number"
                      />
                    </div>
                  </div>

                  {/* Payment Section */}
                  <div className="space-y-4">
                    <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-md">
                      <div className="flex">
                        <FiInfo className="flex-shrink-0 h-5 w-5 text-blue-400 mt-0.5" />
                        <div className="ml-3">
                          <h4 className="text-sm font-medium text-blue-800">
                            Payment Instructions
                          </h4>
                          <p className="text-sm text-blue-700 mt-1">
                            অর্ডার কনফার্ম করতে অনুগ্রহ করে আমাদের bKash
                            পার্সোনাল নম্বরে ৳{totalPrice} পাঠিয়ে পেমেন্টের
                            স্ক্রিনশট আপলোড করুন । 
                            অথবা আপনি যদি ক্যাশ অন ডেলিভারি
                            নিতে চান, তাহলে অর্ডার কনফার্মেশনের জন্য অগ্রিম ৳১০০
                            পরিশোধ করে পেমেন্টের স্ক্রিনশট আপলোড করুন ।
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-pink-50 border border-pink-200 rounded-lg p-4">
                      <div className="flex items-center gap-3">
                        <Image
                          src="/bkash-logo.png"
                          alt="Bkash"
                          width={40}
                          height={40}
                          className="rounded"
                        />
                        <div>
                          <p className="text-sm font-medium text-gray-700">
                            Send Money to:
                          </p>
                          <p className="text-lg font-bold text-pink-600">
                            01959994969
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Upload Payment Proof
                      </label>
                      {imagePreview ? (
                        <div className="relative">
                          <Image
                            src={imagePreview}
                            alt="Payment proof"
                            width={400}
                            height={200}
                            className="rounded-lg border border-gray-200 w-full h-auto"
                          />
                          <button
                            onClick={removeImage}
                            className="absolute top-2 right-2 bg-white/80 hover:bg-white p-1 rounded-full shadow-sm"
                          >
                            <FiX className="h-5 w-5 text-gray-600" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-pink-400 transition">
                          <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            <FiUpload className="w-8 h-8 text-gray-400 mb-2" />
                            <p className="text-sm text-gray-500">
                              <span className="font-semibold text-pink-500">
                                Click to upload
                              </span>{" "}
                              or drag and drop
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              PNG, JPG up to 2MB
                            </p>
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex justify-between gap-4">
                  <button
                    onClick={closeModal}
                    className="px-6 py-3 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <Button
                    onClick={handlePurchase}
                    label={
                      <div className="flex items-center gap-2 justify-center">
                        {loading ? (
                          <span>Processing...</span>
                        ) : (
                          <>
                            <FiCheckCircle className="w-5 h-5" />
                            <span>Place Order (৳{totalPrice})</span>
                          </>
                        )}
                      </div>
                    }
                    loading={loading}
                    disabled={
                      !sessionUser ||
                      totalQuantity <= 0 ||
                      purchaseInfo.address === "" ||
                      purchaseInfo.phone === "" ||
                      !imageFile
                    }
                    className="px-6 py-3 bg-pink-500 hover:bg-pink-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
};

export default PurchaseModal;
