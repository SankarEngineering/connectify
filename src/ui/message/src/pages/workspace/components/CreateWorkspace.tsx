import { useState } from "react";
import { useNavigate } from "react-router";
import { orgApi } from "@/api/apiConfig";
import { OrgCreationRequestOrgTypeEnum } from "@/generated/models/OrgCreationRequest";
import BackButton from "./BackButton";
import FormContainer from "./FormContainer";

interface CreateWorkspaceProps {
  onBack: () => void;
}

const ORG_TYPES = [
  { value: OrgCreationRequestOrgTypeEnum.It, label: "Information Technology" },
  { value: OrgCreationRequestOrgTypeEnum.Commerce, label: "Commerce" },
  { value: OrgCreationRequestOrgTypeEnum.FoodBusiness, label: "Food Business" },
  { value: OrgCreationRequestOrgTypeEnum.Education, label: "Education" },
  { value: OrgCreationRequestOrgTypeEnum.Healthcare, label: "Healthcare" },
  { value: OrgCreationRequestOrgTypeEnum.Manufacturing, label: "Manufacturing" },
  { value: OrgCreationRequestOrgTypeEnum.Finance, label: "Finance" },
  { value: OrgCreationRequestOrgTypeEnum.Hospitality, label: "Hospitality" },
  { value: OrgCreationRequestOrgTypeEnum.Transport, label: "Transport" },
  { value: OrgCreationRequestOrgTypeEnum.RealEstate, label: "Real Estate" },
  { value: OrgCreationRequestOrgTypeEnum.Retail, label: "Retail" },
  { value: OrgCreationRequestOrgTypeEnum.Consulting, label: "Consulting" },
  { value: OrgCreationRequestOrgTypeEnum.Government, label: "Government" },
  { value: OrgCreationRequestOrgTypeEnum.NonProfit, label: "Non-Profit" },
  { value: OrgCreationRequestOrgTypeEnum.Energy, label: "Energy" },
  { value: OrgCreationRequestOrgTypeEnum.Entertainment, label: "Entertainment" },
  { value: OrgCreationRequestOrgTypeEnum.Agriculture, label: "Agriculture" },
  { value: OrgCreationRequestOrgTypeEnum.Telecommunication, label: "Telecommunication" },
  { value: OrgCreationRequestOrgTypeEnum.Pharmaceutical, label: "Pharmaceutical" },
  { value: OrgCreationRequestOrgTypeEnum.Construction, label: "Construction" },
];

export default function CreateWorkspace({ onBack }: CreateWorkspaceProps) {
  const navigate = useNavigate();
  const [workspaceName, setWorkspaceName] = useState("");
  const [orgType, setOrgType] = useState<OrgCreationRequestOrgTypeEnum>(
    OrgCreationRequestOrgTypeEnum.It
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      await orgApi.register({
        orgCreationRequest: {
          name: workspaceName,
          orgType: orgType,
        },
      });
      navigate("/chat");
    } catch (err) {
      console.error("Failed to create workspace:", err);
      setError("Failed to create workspace. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <FormContainer gradientFrom="bg-emerald-500/10" gradientTo="bg-teal-500/10">
      <BackButton onClick={onBack} />

      <div className="text-center mb-10">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mb-6 shadow-xl shadow-emerald-500/25">
          <svg
            className="w-8 h-8 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 4.5v15m7.5-7.5h-15"
            />
          </svg>
        </div>
        <h2 className="text-3xl font-bold text-white mb-2">
          Create your workspace
        </h2>
        <p className="text-slate-400">
          A workspace is where your team communicates
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label
            htmlFor="workspace-name"
            className="block text-sm font-medium text-slate-300 mb-2"
          >
            Workspace name
          </label>
          <input
            id="workspace-name"
            type="text"
            value={workspaceName}
            onChange={(e) => setWorkspaceName(e.target.value)}
            placeholder="e.g., Acme Corp, My Team"
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 
              text-white placeholder:text-slate-500
              focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50
              transition-all duration-200"
            required
            disabled={isLoading}
          />
          <p className="mt-2 text-xs text-slate-500">
            Your workspace URL will be:{" "}
            <span className="text-emerald-400">
              {workspaceName
                ? workspaceName.toLowerCase().replace(/\s+/g, "-")
                : "your-workspace"}
              .connectify.com
            </span>
          </p>
        </div>

        <div>
          <label
            htmlFor="org-type"
            className="block text-sm font-medium text-slate-300 mb-2"
          >
            Organization type
          </label>
          <select
            id="org-type"
            value={orgType}
            onChange={(e) =>
              setOrgType(e.target.value as OrgCreationRequestOrgTypeEnum)
            }
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 
              text-white
              focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50
              transition-all duration-200 appearance-none cursor-pointer"
            disabled={isLoading}
          >
            {ORG_TYPES.map((type) => (
              <option
                key={type.value}
                value={type.value}
                className="bg-slate-900"
              >
                {type.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3 px-4 rounded-xl font-semibold text-white
            bg-gradient-to-r from-emerald-500 to-teal-600
            hover:from-emerald-600 hover:to-teal-700
            focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:ring-offset-2 focus:ring-offset-slate-900
            transform hover:scale-[1.02] active:scale-[0.98]
            transition-all duration-200 shadow-lg shadow-emerald-500/25
            disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <svg
                className="animate-spin h-5 w-5"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Creating...
            </span>
          ) : (
            "Create Workspace"
          )}
        </button>
      </form>
    </FormContainer>
  );
}

