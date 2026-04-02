import { useState, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import { toast } from 'sonner';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { CalendarIcon, Car, User, Phone, Home, DollarSign, Clock, Check, ChevronsUpDown } from 'lucide-react';
import { ParkingSpot } from '@/types/parking';
import { GET_SYSTEM_SETTINGS } from '@/graphql/queries';
import { SystemSettings } from '@/types/graphql-types';
import { COUNTRY_CODES, getCountryCodeFromTimezone } from '@/utils/country-utils';

export interface ReservationFormSubmitData {
  id?: string;
  guestFirstName: string;
  guestLastName: string;
  guestMobileNumber: string;
  reservationNumber: string;
  roomNumber: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleColor: string;
  licensePlate: string;
  spotId: string;
  startDatetime: string;
  endDatetime: string;
  billingMode: 'DAILY' | 'HOURLY';
}

interface ReservationFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableSpots: ParkingSpot[];
  selectedSpot?: ParkingSpot | null;
  initialData?: ReservationFormSubmitData | null;
  onSubmit: (data: ReservationFormSubmitData) => void;
}

export function ReservationForm({ open, onOpenChange, availableSpots, selectedSpot, initialData, onSubmit }: ReservationFormProps) {
  const [validationError, setValidationError] = useState<{ field: string; message: string } | null>(null);
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  
  const { data: settingsData } = useQuery<{ systemSettings: SystemSettings }>(GET_SYSTEM_SETTINGS);
  const dailyRate = settingsData?.systemSettings?.price_per_day || 20;
  const hourlyRate = settingsData?.systemSettings?.price_per_hour || 5;
  
  const [billingMode, setBillingMode] = useState<'DAILY' | 'HOURLY'>('DAILY');
  const [countryCode, setCountryCode] = useState('+1');
  const [openSpotSelect, setOpenSpotSelect] = useState(false);

  const [formData, setFormData] = useState({
    guestFirstName: '',
    guestLastName: '',
    guestMobileNumber: '',
    reservationNumber: '',
    roomNumber: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleColor: '',
    licensePlate: '',
    spotId: selectedSpot?.id || '',
  });

  // Effect to populate form when initialData changes or dialog opens
  useEffect(() => {
    if (open) {
      if (initialData) {
        setStartDate(initialData.startDatetime ? new Date(initialData.startDatetime) : undefined);
        setEndDate(initialData.endDatetime ? new Date(initialData.endDatetime) : undefined);
        setBillingMode(initialData.billingMode || 'DAILY');
        
        const rawMobile = initialData.guestMobileNumber || '';
        
        // Simple check to see if it starts with one of our known codes
        // We match the longest code first to avoid partial matches (e.g. +1 vs +123)
        const sortedCodes = [...COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);
        const matchedCountry = sortedCodes.find(c => rawMobile.startsWith(c.code));
        
        const initialCountryCode = matchedCountry ? matchedCountry.code : '+1';
        const initialMobile = matchedCountry ? rawMobile.slice(matchedCountry.code.length).trim() : rawMobile;

        setCountryCode(initialCountryCode);

        setFormData({
          guestFirstName: initialData.guestFirstName || '',
          guestLastName: initialData.guestLastName || '',
          guestMobileNumber: initialMobile,
          reservationNumber: initialData.reservationNumber || '',
          roomNumber: initialData.roomNumber || '',
          vehicleMake: initialData.vehicleMake || '',
          vehicleModel: initialData.vehicleModel || '',
          vehicleColor: initialData.vehicleColor || '',
          licensePlate: initialData.licensePlate || '',
          spotId: initialData.spotId || '',
        });
      } else {
        // Reset form for new reservation
        setStartDate(undefined);
        setEndDate(undefined);
        setBillingMode('DAILY');
        setCountryCode(getCountryCodeFromTimezone());
        setValidationError(null);
        setFormData({
            guestFirstName: '',
            guestLastName: '',
            guestMobileNumber: '',
            reservationNumber: '',
            roomNumber: '',
            vehicleMake: '',
            vehicleModel: '',
            vehicleColor: '',
            licensePlate: '',
            spotId: selectedSpot?.id || '',
        });
      }
    } else {
        setValidationError(null);
    }
  }, [open, initialData, selectedSpot]);
  
  // Calculate estimated total based on dates and billing mode
  const calculateEstimatedTotal = () => {
    if (!startDate || !endDate) return null;

    const durationMs = endDate.getTime() - startDate.getTime();
    const hours = durationMs / (1000 * 60 * 60);
    const days = durationMs / (1000 * 60 * 60 * 24);

    if (billingMode === 'DAILY') {
      const billableDays = Math.max(1, Math.ceil(days));
      return {
        duration: `${billableDays} day${billableDays !== 1 ? 's' : ''}`,
        rate: dailyRate,
        total: billableDays * dailyRate,
        rateLabel: 'per day'
      };
    } else {
      const billableHours = Math.max(1, hours);
      return {
        duration: `${billableHours.toFixed(1)} hour${billableHours !== 1 ? 's' : ''}`,
        rate: hourlyRate,
        total: billableHours * hourlyRate,
        rateLabel: 'per hour'
      };
    }
  };

  const estimatedTotal = calculateEstimatedTotal();

  const validateForm = () => {
    if (!formData.guestFirstName.trim()) return { field: 'guestFirstName', message: "First Name is required" };
    if (!formData.guestLastName.trim()) return { field: 'guestLastName', message: "Last Name is required" };
    if (!formData.guestMobileNumber.trim()) return { field: 'guestMobileNumber', message: "Mobile Number is required" };
    if (!formData.roomNumber.trim()) return { field: 'roomNumber', message: "Room Number is required" };
    if (!formData.vehicleMake.trim()) return { field: 'vehicleMake', message: "Vehicle Make is required" };
    if (!formData.vehicleModel.trim()) return { field: 'vehicleModel', message: "Vehicle Model is required" };
    if (!formData.vehicleColor.trim()) return { field: 'vehicleColor', message: "Vehicle Color is required" };
    if (!formData.licensePlate.trim()) return { field: 'licensePlate', message: "License Plate is required" };
    if (!startDate) return { field: 'startDate', message: "Start Date & Time is required" };
    if (!endDate) return { field: 'endDate', message: "End Date & Time is required" };
    if (!formData.spotId) return { field: 'spotId', message: "Parking Spot is required" };
    
    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const error = validateForm();
    if (error) {
        setValidationError(error);
        return;
    }
    
    // Clear any previous errors
    setValidationError(null);

    if (!startDate || !endDate) {
      return;
    }

    if (endDate <= startDate) {
      toast.error("End time must be after start time");
      return; 
    }
    
    const fullMobileNumber = `${countryCode}${formData.guestMobileNumber}`;

    onSubmit({
      ...formData,
      guestMobileNumber: fullMobileNumber,
      startDatetime: startDate.toISOString(),
      endDatetime: endDate.toISOString(),
      billingMode,
      ...(initialData?.id ? { id: initialData.id } : {}), // Pass ID if editing
    });
    // Dialog closing is handled by parent on success
  };

  const updateField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleMobileNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow only numbers and max 10 digits
    if (/^\d*$/.test(value) && value.length <= 10) {
      updateField('guestMobileNumber', value);
    }
  };

  const clearErrorOnFocus = (field: string) => {
    if (validationError?.field === field) {
      setValidationError(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-heading">New Parking Reservation</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4" noValidate>
          {/* Guest Information */}
          <div className="space-y-4">
            <h3 className="font-heading font-semibold flex items-center gap-2">
              <User className="w-4 h-4" /> Guest Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name <span className="text-red-500">*</span></Label>
                <Input
                  id="firstName"
                  placeholder="John"
                  value={formData.guestFirstName}
                  onChange={(e) => {
                    updateField('guestFirstName', e.target.value);
                    if (validationError?.field === 'guestFirstName') setValidationError(null);
                  }}
                  onFocus={() => clearErrorOnFocus('guestFirstName')}
                  className={validationError?.field === 'guestFirstName' ? 'border-red-500' : ''}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name <span className="text-red-500">*</span></Label>
                <Input
                  id="lastName"
                  placeholder="Doe"
                  value={formData.guestLastName}
                  onChange={(e) => {
                    updateField('guestLastName', e.target.value);
                    if (validationError?.field === 'guestLastName') setValidationError(null);
                  }}
                  onFocus={() => clearErrorOnFocus('guestLastName')}
                  className={validationError?.field === 'guestLastName' ? 'border-red-500' : ''}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mobile" className="flex items-center gap-1">
                  <Phone className="w-3 h-3" /> Mobile Number <span className="text-red-500">*</span>
                </Label>
                <div className="flex gap-2">
                  <Select value={countryCode} onValueChange={setCountryCode}>
                    <SelectTrigger className="w-[100px]">
                      <SelectValue placeholder="Code" />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRY_CODES.map((country) => (
                        <SelectItem key={country.code} value={country.code}>
                          {country.code} ({country.country})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    id="mobile"
                    type="tel"
                    placeholder="9876543210"
                    value={formData.guestMobileNumber}
                    onChange={(e) => {
                      handleMobileNumberChange(e);
                      if (validationError?.field === 'guestMobileNumber') setValidationError(null);
                    }}
                    onFocus={() => clearErrorOnFocus('guestMobileNumber')}
                    className={`flex-1 ${validationError?.field === 'guestMobileNumber' ? 'border-red-500' : ''}`}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="room" className="flex items-center gap-1">
                  <Home className="w-3 h-3" /> Room Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="room"
                  placeholder="514"
                  value={formData.roomNumber}
                  onChange={(e) => {
                    updateField('roomNumber', e.target.value);
                    if (validationError?.field === 'roomNumber') setValidationError(null);
                  }}
                  onFocus={() => clearErrorOnFocus('roomNumber')}
                  className={validationError?.field === 'roomNumber' ? 'border-red-500' : ''}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reservationNumber">Booking Confirmation ID</Label>
                <Input
                  id="reservationNumber"
                  placeholder="CONF-12345"
                  value={formData.reservationNumber}
                  onChange={(e) => updateField('reservationNumber', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Vehicle Information */}
          <div className="space-y-4">
            <h3 className="font-heading font-semibold flex items-center gap-2">
              <Car className="w-4 h-4" /> Vehicle Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="vehicleMake">Make <span className="text-red-500">*</span></Label>
                <Input
                  id="vehicleMake"
                  placeholder="Toyota"
                  value={formData.vehicleMake}
                  onChange={(e) => {
                    updateField('vehicleMake', e.target.value);
                    if (validationError?.field === 'vehicleMake') setValidationError(null);
                  }}
                  onFocus={() => clearErrorOnFocus('vehicleMake')}
                  className={validationError?.field === 'vehicleMake' ? 'border-red-500' : ''}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vehicleModel">Model <span className="text-red-500">*</span></Label>
                <Input
                  id="vehicleModel"
                  placeholder="Camry"
                  value={formData.vehicleModel}
                  onChange={(e) => {
                    updateField('vehicleModel', e.target.value);
                    if (validationError?.field === 'vehicleModel') setValidationError(null);
                  }}
                  onFocus={() => clearErrorOnFocus('vehicleModel')}
                  className={validationError?.field === 'vehicleModel' ? 'border-red-500' : ''}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vehicleColor">Color <span className="text-red-500">*</span></Label>
                <Input
                  id="vehicleColor"
                  placeholder="White"
                  value={formData.vehicleColor}
                  onChange={(e) => {
                    updateField('vehicleColor', e.target.value);
                    if (validationError?.field === 'vehicleColor') setValidationError(null);
                  }}
                  onFocus={() => clearErrorOnFocus('vehicleColor')}
                  className={validationError?.field === 'vehicleColor' ? 'border-red-500' : ''}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="licensePlate">License Plate <span className="text-red-500">*</span></Label>
                <Input
                  id="licensePlate"
                  placeholder="ABC-1234"
                  value={formData.licensePlate}
                  onChange={(e) => {
                    updateField('licensePlate', e.target.value.toUpperCase());
                    if (validationError?.field === 'licensePlate') setValidationError(null);
                  }}
                  onFocus={() => clearErrorOnFocus('licensePlate')}
                  className={`uppercase ${validationError?.field === 'licensePlate' ? 'border-red-500' : ''}`}
                />
              </div>
            </div>
          </div>

          {/* Reservation Details */}
          <div className="space-y-4">
            <h3 className="font-heading font-semibold flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" /> Reservation Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Start Date & Time */}
              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  <CalendarIcon className="w-3 h-3" /> Start Date & Time <span className="text-red-500">*</span>
                </Label>
                <DatePicker
                  selected={startDate}
                  onChange={(date) => {
                      setStartDate(date || undefined);
                      if (validationError?.field === 'startDate') setValidationError(null);
                      // If new start date is after end date, clear end date or push it
                      if (date && endDate && date >= endDate) {
                          setEndDate(undefined);
                      }
                  }}
                  onFocus={() => clearErrorOnFocus('startDate')}
                  showTimeSelect
                  timeFormat="HH:mm"
                  timeIntervals={60}
                  dateFormat="MMM d, yyyy h:mm aa"
                  placeholderText="Select start date & time"
                  className={`w-full px-3 py-2 border rounded-md ${validationError?.field === 'startDate' ? 'border-red-500' : ''}`}
                  wrapperClassName="w-full"
                  minDate={new Date()}
                />
              </div>
              {/* End Date & Time */}
              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  <Clock className="w-3 h-3" /> End Date & Time <span className="text-red-500">*</span>
                </Label>
                <DatePicker
                  selected={endDate}
                  onChange={(date) => {
                    setEndDate(date || undefined);
                    if (validationError?.field === 'endDate') setValidationError(null);
                  }}
                  onFocus={() => clearErrorOnFocus('endDate')}
                  showTimeSelect
                  timeFormat="HH:mm"
                  timeIntervals={60}
                  dateFormat="MMM d, yyyy h:mm aa"
                  placeholderText="Select end date & time"
                  className={`w-full px-3 py-2 border rounded-md ${validationError?.field === 'endDate' ? 'border-red-500' : ''}`}
                  wrapperClassName="w-full"
                  minDate={startDate || new Date()}
                  onSelect={(date) => {
                    setEndDate(date || undefined);
                    if (validationError?.field === 'endDate') setValidationError(null);
                  }}
                  filterTime={(time) => {
                      if (!startDate) return true;
                      return time.getTime() > startDate.getTime();
                  }}
                />
              </div>
              {/* Assign Spot */}
              <div className="space-y-2">
                <Label htmlFor="spot" className="flex items-center">Assign Spot <span className="text-red-500">*</span></Label>
                <Popover open={openSpotSelect} onOpenChange={setOpenSpotSelect} modal={true}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={openSpotSelect}
                      onClick={() => clearErrorOnFocus('spotId')}
                      className={`w-full justify-between ${validationError?.field === 'spotId' ? 'border-red-500' : ''}`}
                    >
                      {formData.spotId
                        ? availableSpots.find((spot) => spot.id === formData.spotId)?.spotNumber 
                          ? `Spot #${availableSpots.find((spot) => spot.id === formData.spotId)?.spotNumber}`
                          : "Select a spot"
                        : "Select a spot"}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                    <Command
                      filter={(value, search) => {
                        if (value.includes(search)) return 1
                        return 0
                      }}
                    >
                      <CommandInput placeholder="Search spot number..." />
                      <CommandList className="max-h-[200px] overflow-y-auto">
                        <CommandEmpty>No spot found.</CommandEmpty>
                        <CommandGroup>
                          {availableSpots.map((spot) => (
                            <CommandItem
                              key={spot.id}
                              value={`Spot #${spot.spotNumber}`}
                              onSelect={() => {
                                updateField('spotId', spot.id === formData.spotId ? "" : spot.id)
                                setOpenSpotSelect(false)
                                if (validationError?.field === 'spotId') setValidationError(null);
                              }}
                            >
                              Spot #{spot.spotNumber}
                              <Check
                                className={cn(
                                  "ml-auto h-4 w-4",
                                  formData.spotId === spot.id ? "opacity-100" : "opacity-0"
                                )}
                              />
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              {/* Billing Mode */}
              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  <DollarSign className="w-3 h-3" /> Billing Mode <span className="text-red-500">*</span>
                </Label>
                <div className="flex gap-4 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="billingMode"
                      value="DAILY"
                      checked={billingMode === 'DAILY'}
                      onChange={(e) => setBillingMode(e.target.value as 'DAILY' | 'HOURLY')}
                      className="w-4 h-4 text-primary"
                    />
                    <span className="text-sm">Daily Rate (${dailyRate}/day)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="billingMode"
                      value="HOURLY"
                      checked={billingMode === 'HOURLY'}
                      onChange={(e) => setBillingMode(e.target.value as 'DAILY' | 'HOURLY')}
                      className="w-4 h-4 text-primary"
                    />
                    <span className="text-sm">Hourly Rate (${hourlyRate}/hr)</span>
                  </label>
                </div>
              </div>
            </div>
            
            {/* Estimated Total Display */}
            {estimatedTotal && (
              <div className="mt-4 p-4 bg-muted rounded-lg border">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Estimated Total</p>
                    <p className="text-xs text-muted-foreground">
                      {estimatedTotal.duration} × ${estimatedTotal.rate.toFixed(2)} {estimatedTotal.rateLabel}
                    </p>
                  </div>
                  <p className="text-2xl font-bold text-primary">
                    ${estimatedTotal.total.toFixed(2)}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-between items-center pt-4">
             <div className="text-red-500 text-sm font-medium h-5">
                {`${validationError?.message ? validationError?.message : ''}`}
             </div>
             <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Save Reservation
                </Button>
             </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
