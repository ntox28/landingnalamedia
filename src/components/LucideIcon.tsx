import {
  FileImage,
  Sparkles,
  Tv,
  Layers,
  Stamp,
  Briefcase,
  Shirt,
  Award,
  Zap,
  Cpu,
  CheckCircle,
  Percent,
  Palette,
  HeartHandshake,
  MessageSquare,
  Users,
  UploadCloud,
  Printer,
  Truck,
  Phone,
  Mail,
  MapPin,
  Clock,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Star,
  X,
  ExternalLink,
  Menu,
  Send,
  ShieldCheck,
  Check,
  LayoutDashboard,
  FileCheck2,
  BarChart3,
  Grid,
  Lock,
  FileText,
  UserPlus,
  LogIn,
  ArrowLeft,
  Calculator,
  PackageCheck,
  TrendingUp,
  Maximize2,
  Receipt,
  BookOpen,
  AlertCircle,
  Search,
  Store,
  Package,
  Calendar,
  Archive,
  RefreshCw,
  Loader2,
  Smartphone,
  Hash,
  ArrowLeftRight,
  HelpCircle,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  Save,
  Image,
  Settings,
  ShieldAlert,
  Globe,
  Quote,
  Newspaper
} from "lucide-react";

interface LucideIconProps {
  name: string;
  className?: string;
  size?: number;
}

export default function LucideIcon({ name, className = "", size = 24 }: LucideIconProps) {
  switch (name) {
    case "FileImage":
      return <FileImage className={className} size={size} />;
    case "Sparkles":
      return <Sparkles className={className} size={size} />;
    case "Tv":
      return <Tv className={className} size={size} />;
    case "Layers":
      return <Layers className={className} size={size} />;
    case "Stamp":
      return <Stamp className={className} size={size} />;
    case "Briefcase":
      return <Briefcase className={className} size={size} />;
    case "Shirt":
      return <Shirt className={className} size={size} />;
    case "Award":
      return <Award className={className} size={size} />;
    case "Zap":
      return <Zap className={className} size={size} />;
    case "Cpu":
      return <Cpu className={className} size={size} />;
    case "CheckCircle":
      return <CheckCircle className={className} size={size} />;
    case "Percent":
      return <Percent className={className} size={size} />;
    case "Palette":
      return <Palette className={className} size={size} />;
    case "HeartHandshake":
      return <HeartHandshake className={className} size={size} />;
    case "MessageSquare":
      return <MessageSquare className={className} size={size} />;
    case "Users":
      return <Users className={className} size={size} />;
    case "UploadCloud":
      return <UploadCloud className={className} size={size} />;
    case "Printer":
      return <Printer className={className} size={size} />;
    case "Truck":
      return <Truck className={className} size={size} />;
    case "Phone":
      return <Phone className={className} size={size} />;
    case "Mail":
      return <Mail className={className} size={size} />;
    case "MapPin":
      return <MapPin className={className} size={size} />;
    case "Clock":
      return <Clock className={className} size={size} />;
    case "ArrowRight":
      return <ArrowRight className={className} size={size} />;
    case "ChevronRight":
      return <ChevronRight className={className} size={size} />;
    case "ChevronLeft":
      return <ChevronLeft className={className} size={size} />;
    case "Star":
      return <Star className={className} size={size} />;
    case "X":
      return <X className={className} size={size} />;
    case "ExternalLink":
      return <ExternalLink className={className} size={size} />;
    case "Menu":
      return <Menu className={className} size={size} />;
    case "Send":
      return <Send className={className} size={size} />;
    case "ShieldCheck":
      return <ShieldCheck className={className} size={size} />;
    case "Check":
      return <Check className={className} size={size} />;
    case "LayoutDashboard":
      return <LayoutDashboard className={className} size={size} />;
    case "FileCheck2":
      return <FileCheck2 className={className} size={size} />;
    case "BarChart3":
      return <BarChart3 className={className} size={size} />;
    case "Grid":
      return <Grid className={className} size={size} />;
    case "Lock":
      return <Lock className={className} size={size} />;
    case "FileText":
      return <FileText className={className} size={size} />;
    case "UserPlus":
      return <UserPlus className={className} size={size} />;
    case "LogIn":
      return <LogIn className={className} size={size} />;
    case "ArrowLeft":
      return <ArrowLeft className={className} size={size} />;
    case "Calculator":
      return <Calculator className={className} size={size} />;
    case "PackageCheck":
      return <PackageCheck className={className} size={size} />;
    case "TrendingUp":
      return <TrendingUp className={className} size={size} />;
    case "Maximize2":
      return <Maximize2 className={className} size={size} />;
    case "Receipt":
      return <Receipt className={className} size={size} />;
    case "BookOpen":
      return <BookOpen className={className} size={size} />;
    case "AlertCircle":
      return <AlertCircle className={className} size={size} />;
    case "Search":
      return <Search className={className} size={size} />;
    case "Store":
      return <Store className={className} size={size} />;
    case "Package":
      return <Package className={className} size={size} />;
    case "Calendar":
      return <Calendar className={className} size={size} />;
    case "Archive":
      return <Archive className={className} size={size} />;
    case "RefreshCw":
      return <RefreshCw className={className} size={size} />;
    case "Loader2":
      return <Loader2 className={className} size={size} />;
    case "Smartphone":
      return <Smartphone className={className} size={size} />;
    case "Hash":
      return <Hash className={className} size={size} />;
    case "ArrowLeftRight":
      return <ArrowLeftRight className={className} size={size} />;
    case "HelpCircle":
      return <HelpCircle className={className} size={size} />;
    case "LogOut":
      return <LogOut className={className} size={size} />;
    case "Plus":
      return <Plus className={className} size={size} />;
    case "Trash2":
      return <Trash2 className={className} size={size} />;
    case "Edit3":
      return <Edit3 className={className} size={size} />;
    case "Eye":
      return <Eye className={className} size={size} />;
    case "EyeOff":
      return <EyeOff className={className} size={size} />;
    case "Save":
      return <Save className={className} size={size} />;
    case "Image":
      return <Image className={className} size={size} />;
    case "Settings":
      return <Settings className={className} size={size} />;
    case "ShieldAlert":
      return <ShieldAlert className={className} size={size} />;
    case "Globe":
      return <Globe className={className} size={size} />;
    case "Quote":
      return <Quote className={className} size={size} />;
    case "Newspaper":
      return <Newspaper className={className} size={size} />;
    default:
      return <Printer className={className} size={size} />;
  }
}
